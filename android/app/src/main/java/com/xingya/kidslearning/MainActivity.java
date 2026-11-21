package com.xingya.kidslearning;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // 手机扫码设置:自定义插件要在 super.onCreate 之前注册
        registerPlugin(ScanSetupPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
