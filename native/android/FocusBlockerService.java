package app.suru.dayplanner;

import android.accessibilityservice.AccessibilityService;
import android.view.accessibility.AccessibilityEvent;
import android.view.WindowManager;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Button;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.PixelFormat;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.content.SharedPreferences;
import android.view.WindowManager.LayoutParams;
import java.util.Set;

public class FocusBlockerService extends AccessibilityService {
    private static FocusBlockerService instance;
    private WindowManager windowManager;
    private View blockerView;\n    private TextView timerView;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private String currentPackage = "";
    private final Runnable ticker = new Runnable() {
        @Override public void run() {
            SharedPreferences prefs = getSharedPreferences("SuruBlocker",0);
            long until = prefs.getLong("activeUntil",0);
            if (!prefs.getBoolean("active",false) || until <= System.currentTimeMillis()) {
                prefs.edit().putBoolean("active",false).apply();
                removeBlocker();
                return;
            }
            TextView timer = blockerView == null ? null : blockerView.findViewWithTag("timer");
            if (timer != null) {
                long seconds=Math.max(0,(until-System.currentTimeMillis())/1000);
                timer.setText(String.format("%02d:%02d remaining",seconds/60,seconds%60));
            }
            handler.postDelayed(this,1000);
        }
    };

    @Override public void onServiceConnected() { super.onServiceConnected(); instance=this; }
    @Override public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null || event.getPackageName()==null) return;
        currentPackage=event.getPackageName().toString();
        SharedPreferences prefs=getSharedPreferences("SuruBlocker",0);
        long until=prefs.getLong("activeUntil",0);
        boolean active=prefs.getBoolean("active",false) && until>System.currentTimeMillis();
        if (!active) { prefs.edit().putBoolean("active",false).apply(); removeBlocker(); return; }
        if (currentPackage.equals(getPackageName())) { removeBlocker(); return; }
        Set<String> blocked=prefs.getStringSet("blockedPackages", java.util.Collections.emptySet());
        if (blocked.contains(currentPackage)) showBlocker();
        else removeBlocker();
    }

    private void showBlocker() {
        if (!Settings.canDrawOverlays(this)) return;
        if (blockerView != null) return;
        windowManager=(WindowManager)getSystemService(WINDOW_SERVICE);
        LinearLayout panel=new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        panel.setPadding(36,48,36,48);
        panel.setBackgroundColor(Color.rgb(20,34,28));
        TextView mark=new TextView(this); mark.setText("s."); mark.setTextColor(Color.rgb(124,211,164)); mark.setTextSize(42); mark.setTypeface(Typeface.DEFAULT,Typeface.BOLD); mark.setGravity(Gravity.CENTER);
        TextView title=new TextView(this); title.setText("Focus session active"); title.setTextColor(Color.WHITE); title.setTextSize(25); title.setTypeface(Typeface.DEFAULT,Typeface.BOLD); title.setGravity(Gravity.CENTER); title.setPadding(0,24,0,10);
        TextView body=new TextView(this); body.setText("This app is on your focus list. Your other apps are still available."); body.setTextColor(Color.LTGRAY); body.setTextSize(15); body.setGravity(Gravity.CENTER); body.setPadding(0,0,0,22);
        TextView timer=new TextView(this); timerView=timer; timer.setTextColor(Color.rgb(124,211,164)); timer.setTextSize(22); timer.setGravity(Gravity.CENTER); timer.setPadding(0,0,0,26);
        Button open=new Button(this); open.setText("Open Suru to end with PIN");
        open.setOnClickListener(v->{ Intent i=getPackageManager().getLaunchIntentForPackage(getPackageName()); if(i!=null){i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_SINGLE_TOP);startActivity(i);} });
        panel.addView(mark); panel.addView(title); panel.addView(body); panel.addView(timer); panel.addView(open);
        LayoutParams lp=new LayoutParams(LayoutParams.MATCH_PARENT,LayoutParams.MATCH_PARENT,LayoutParams.TYPE_APPLICATION_OVERLAY,LayoutParams.FLAG_LAYOUT_IN_SCREEN|LayoutParams.FLAG_LAYOUT_NO_LIMITS,PixelFormat.TRANSLUCENT);
        lp.gravity=Gravity.TOP|Gravity.START;
        try { windowManager.addView(panel,lp); blockerView=panel; handler.removeCallbacks(ticker); handler.post(ticker); }
        catch(Exception ignored) { blockerView=null; }
    }

    private void removeBlocker() {
        handler.removeCallbacks(ticker);
        if(windowManager!=null && blockerView!=null){ try{windowManager.removeView(blockerView);}catch(Exception ignored){} }
        blockerView=null;
    }
    public static void clearOverlay(){ if(instance!=null) instance.handler.post(instance::removeBlocker); }
    @Override public void onInterrupt(){ removeBlocker(); }
    @Override public void onDestroy(){ removeBlocker(); instance=null; super.onDestroy(); }
}