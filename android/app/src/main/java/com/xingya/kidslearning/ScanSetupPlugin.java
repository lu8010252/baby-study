package com.xingya.kidslearning;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Enumeration;

/**
 * 手机扫码设置:电视上临时开一个局域网小网页服务,二维码里是地址和一次性令牌。
 * 手机扫码打开设置页,填完提交,电视端收到后自动保存。只在设置页打开二维码时运行。
 */
@CapacitorPlugin(name = "ScanSetup")
public class ScanSetupPlugin extends Plugin {
    private static final int MAX_BODY = 64 * 1024;

    private volatile ServerSocket server;
    private volatile String token = "";
    private volatile String configJson = "{}";

    @PluginMethod
    public void start(PluginCall call) {
        stopServer();
        try {
            String config = call.getString("config");
            configJson = config == null ? "{}" : config;
            token = randomToken();
            final String ip = localIp();
            if (ip == null) {
                call.reject("没有找到局域网地址,请确认已连上 Wi-Fi 或网线");
                return;
            }
            final ServerSocket local = new ServerSocket(0);
            server = local;
            Thread thread = new Thread(new Runnable() {
                @Override
                public void run() {
                    serve(local);
                }
            }, "scan-setup");
            thread.setDaemon(true);
            thread.start();
            JSObject result = new JSObject();
            result.put("url", "http://" + ip + ":" + local.getLocalPort() + "/?t=" + token);
            call.resolve(result);
        } catch (Exception error) {
            stopServer();
            call.reject("无法启动扫码设置:" + error.getMessage());
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        stopServer();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        stopServer();
    }

    private void stopServer() {
        ServerSocket local = server;
        server = null;
        token = "";
        if (local != null) {
            try {
                local.close();
            } catch (Exception ignored) {
                // 已经关闭
            }
        }
    }

    private static String randomToken() {
        byte[] bytes = new byte[6];
        new SecureRandom().nextBytes(bytes);
        StringBuilder builder = new StringBuilder();
        for (byte value : bytes) builder.append(String.format("%02x", value & 0xff));
        return builder.toString();
    }

    private static String localIp() {
        try {
            Enumeration<NetworkInterface> interfaces = NetworkInterface.getNetworkInterfaces();
            while (interfaces != null && interfaces.hasMoreElements()) {
                NetworkInterface item = interfaces.nextElement();
                if (!item.isUp() || item.isLoopback()) continue;
                Enumeration<InetAddress> addresses = item.getInetAddresses();
                while (addresses.hasMoreElements()) {
                    InetAddress address = addresses.nextElement();
                    if (address instanceof Inet4Address && address.isSiteLocalAddress()) {
                        return address.getHostAddress();
                    }
                }
            }
        } catch (Exception ignored) {
            // 取不到就返回空
        }
        return null;
    }

    private void serve(ServerSocket local) {
        while (!local.isClosed()) {
            try {
                Socket socket = local.accept();
                socket.setSoTimeout(5000);
                try {
                    handle(socket);
                } finally {
                    try {
                        socket.close();
                    } catch (Exception ignored) {
                        // 忽略
                    }
                }
            } catch (Exception error) {
                if (local.isClosed()) return;
            }
        }
    }

    private void handle(Socket socket) throws Exception {
        InputStream in = socket.getInputStream();
        OutputStream out = socket.getOutputStream();

        ByteArrayOutputStream head = new ByteArrayOutputStream();
        int state = 0;
        while (state < 4 && head.size() < MAX_BODY) {
            int value = in.read();
            if (value < 0) return;
            head.write(value);
            if ((value == '\r' && (state == 0 || state == 2)) || (value == '\n' && (state == 1 || state == 3))) state++;
            else state = value == '\r' ? 1 : 0;
        }
        String headText = new String(head.toByteArray(), StandardCharsets.UTF_8);
        String[] lines = headText.split("\r\n");
        if (lines.length == 0) return;
        String[] first = lines[0].split(" ");
        if (first.length < 2) return;
        String method = first[0];
        String target = first[1];

        int contentLength = 0;
        for (int index = 1; index < lines.length; index++) {
            String line = lines[index];
            if (line.toLowerCase().startsWith("content-length:")) {
                try {
                    contentLength = Integer.parseInt(line.substring(15).trim());
                } catch (Exception ignored) {
                    contentLength = 0;
                }
            }
        }
        if (contentLength > MAX_BODY) {
            respond(out, 413, "text/plain", "too large".getBytes(StandardCharsets.UTF_8));
            return;
        }
        byte[] body = new byte[contentLength];
        int read = 0;
        while (read < contentLength) {
            int count = in.read(body, read, contentLength - read);
            if (count < 0) break;
            read += count;
        }

        String path = target;
        String query = "";
        int mark = target.indexOf('?');
        if (mark >= 0) {
            path = target.substring(0, mark);
            query = target.substring(mark + 1);
        }
        String expected = token;
        if (expected.isEmpty() || !query.contains("t=" + expected)) {
            respond(out, 403, "text/plain", "forbidden".getBytes(StandardCharsets.UTF_8));
            return;
        }

        if ("GET".equals(method) && "/".equals(path)) {
            InputStream asset = getContext().getAssets().open("public/setup.html");
            ByteArrayOutputStream page = new ByteArrayOutputStream();
            byte[] buffer = new byte[4096];
            int count;
            while ((count = asset.read(buffer)) > 0) page.write(buffer, 0, count);
            asset.close();
            respond(out, 200, "text/html", page.toByteArray());
        } else if ("GET".equals(method) && "/config".equals(path)) {
            respond(out, 200, "application/json", configJson.getBytes(StandardCharsets.UTF_8));
        } else if ("POST".equals(method) && "/save".equals(path)) {
            try {
                JSObject data = new JSObject(new String(body, 0, read, StandardCharsets.UTF_8));
                notifyListeners("setup", data);
                respond(out, 200, "application/json", "{\"ok\":true}".getBytes(StandardCharsets.UTF_8));
            } catch (Exception error) {
                respond(out, 400, "application/json", "{\"ok\":false}".getBytes(StandardCharsets.UTF_8));
            }
        } else {
            respond(out, 404, "text/plain", "not found".getBytes(StandardCharsets.UTF_8));
        }
    }

    private static void respond(OutputStream out, int status, String type, byte[] body) throws Exception {
        String reason = status == 200 ? "OK" : "Error";
        String head = "HTTP/1.1 " + status + " " + reason + "\r\n"
            + "Content-Type: " + type + "; charset=utf-8\r\n"
            + "Content-Length: " + body.length + "\r\n"
            + "Cache-Control: no-store\r\n"
            + "Connection: close\r\n\r\n";
        out.write(head.getBytes(StandardCharsets.UTF_8));
        out.write(body);
        out.flush();
    }
}
