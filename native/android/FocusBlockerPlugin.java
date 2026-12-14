package app.suru.dayplanner;

import android.content.Intent;
import android.provider.Settings;
import android.net.Uri;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import com.getcapacitor.*;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.*;

@CapacitorPlugin(name = "FocusBlocker")
public class FocusBlockerPlugin extends Plugin {
    @PluginMethod public void getInstalledApps(PluginCall call) {
        JSONArray list = new JSONArray();
        PackageManager pm = getContext().getPackageManager();
        for (ApplicationInfo info : pm.getInstalledApplications(PackageManager.GET_META_DATA)) {
            Intent launch = pm.getLaunchIntentForPackage(info.packageName);
            if (launch == null || info.packageName.equals(getContext().getPackageName())) continue;
            try {
                JSONObject item = new JSONObject();
                item.put("name", pm.getApplicationLabel(info).toString());
                item.put("packageName", info.packageName);
                list.put(item);
            } catch (Exception ignored) {}
        }
        JSObject result = new JSObject(); result.put("apps", list); call.resolve(result);
    }

    @PluginMethod public void getPermissions(PluginCall call) {
        String enabled = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        String component = getContext().getPackageName() + "/" + FocusBlockerService.class.getName();
        boolean accessibility = enabled != null && enabled.toLowerCase().contains(component.toLowerCase());
        boolean overlay = android.provider.Settings.canDrawOverlays(getContext());
        JSObject result = new JSObject(); result.put("accessibilityEnabled", accessibility); result.put("overlayAllowed", overlay); call.resolve(result);
    }

    @PluginMethod public void openAccessibilitySettings(PluginCall call) {
        getContext().startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    @PluginMethod public void openOverlaySettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getContext().getPackageName()));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod public void startFocus(PluginCall call) {
        JSArray apps = call.getArray("packages", new JSArray());
        int minutes = call.getInt("durationMinutes", 25);
        if (minutes < 1 || minutes > 240) { call.reject("Choose a duration from 1 to 240 minutes."); return; }
        if (!Settings.canDrawOverlays(getContext())) { call.reject("Allow display over other apps first."); return; }
        String enabled = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        String component = getContext().getPackageName() + "/" + FocusBlockerService.class.getName();
        if (enabled == null || !enabled.toLowerCase().contains(component.toLowerCase())) { call.reject("Enable Suru's focus service in Accessibility settings first."); return; }
        Set<String> selected = new HashSet<>();
        for (int i=0;i<apps.length();i++) { String p=apps.optString(i,""); if(!p.isEmpty() && !p.equals(getContext().getPackageName())) selected.add(p); }
        if (selected.isEmpty()) { call.reject("Select at least one app."); return; }
        getContext().getSharedPreferences("SuruBlocker",0).edit()
            .putStringSet("blockedPackages", selected)
            .putLong("activeUntil", System.currentTimeMillis() + minutes*60_000L)
            .putBoolean("active", true).apply();
        JSObject result = new JSObject(); result.put("active", true); result.put("activeUntil", System.currentTimeMillis()+minutes*60_000L); call.resolve(result);
    }

    @PluginMethod public void stopFocus(PluginCall call) {
        getContext().getSharedPreferences("SuruBlocker",0).edit().putBoolean("active",false).remove("activeUntil").apply();
        FocusBlockerService.clearOverlay();
        JSObject result = new JSObject(); result.put("active",false); call.resolve(result);
    }

    @PluginMethod public void getFocusStatus(PluginCall call) {
        android.content.SharedPreferences p=getContext().getSharedPreferences("SuruBlocker",0);
        boolean active=p.getBoolean("active",false) && p.getLong("activeUntil",0)>System.currentTimeMillis();
        JSObject result = new JSObject(); result.put("active",active); result.put("activeUntil",p.getLong("activeUntil",0)); call.resolve(result);
    }
}