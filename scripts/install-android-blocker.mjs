import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const pkg='app/suru/dayplanner';
const javaDir=path.join(root,'android/app/src/main/java',pkg);
const resDir=path.join(root,'android/app/src/main/res/xml');
fs.mkdirSync(javaDir,{recursive:true});
fs.mkdirSync(resDir,{recursive:true});
for (const file of ['FocusBlockerPlugin.java','FocusBlockerService.java']) {
  fs.copyFileSync(path.join(root,'native/android',file),path.join(javaDir,file));
}
fs.copyFileSync(path.join(root,'native/android/focus_blocker_accessibility.xml'),path.join(resDir,'focus_blocker_accessibility.xml'));

const stringsPath=path.join(root,'android/app/src/main/res/values/strings.xml');
let strings=fs.readFileSync(stringsPath,'utf8');
if(!strings.includes('focus_blocker_description')) strings=strings.replace('</resources>','  <string name="focus_blocker_description">Detects only which app is currently open so Suru can show your user-selected focus block screen. It does not read screen text or record keystrokes.</string>\n</resources>');
fs.writeFileSync(stringsPath,strings);

const manifestPath=path.join(root,'android/app/src/main/AndroidManifest.xml');
let manifest=fs.readFileSync(manifestPath,'utf8');
if(!manifest.includes('FocusBlockerService')) {
  manifest=manifest.replace('<manifest', '<manifest');
  manifest=manifest.replace('<application', '<uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />\n    <uses-permission android:name="android.permission.QUERY_ALL_PACKAGES" />\n    <application');
  manifest=manifest.replace('</application>', `    <service android:name=".FocusBlockerService" android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE" android:exported="false" android:label="Suru focus blocker">
            <intent-filter><action android:name="android.accessibilityservice.AccessibilityService" /></intent-filter>
            <meta-data android:name="android.accessibilityservice" android:resource="@xml/focus_blocker_accessibility" />
        </service>
    </application>`);
  fs.writeFileSync(manifestPath,manifest);
}
const main=path.join(javaDir,'MainActivity.java');
let activity=fs.readFileSync(main,'utf8');
if(!activity.includes('FocusBlockerPlugin')) {
  activity=activity.replace('import com.getcapacitor.BridgeActivity;', 'import com.getcapacitor.BridgeActivity;\nimport android.os.Bundle;');
  activity=activity.replace('public class MainActivity extends BridgeActivity {', 'public class MainActivity extends BridgeActivity {\n    @Override\n    public void onCreate(Bundle savedInstanceState) {\n        registerPlugin(FocusBlockerPlugin.class);\n        super.onCreate(savedInstanceState);\n    }');
  fs.writeFileSync(main,activity);
}
console.log('Native focus blocker installed into generated Android project.');
