import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,cpSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import os from 'node:os';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), mobile=path.join(root,'mobile');
const dest=path.join(mobile,'android'), templates=path.join(mobile,'platform_templates','android');
if(existsSync(dest)){console.log('mobile/android sudah ada. Tidak ditimpa.');process.exit(0)}
const scratch=mkdtempSync(path.join(os.tmpdir(),'nadi-flutter-'));
const flutter=process.platform==='win32'?'flutter.bat':'flutter';
function patch(file,fn){const old=readFileSync(file,'utf8'), next=fn(old); if(next===old)throw Error('Template tidak dikenali: '+file);writeFileSync(file,next)}
function replace(s,pattern,value){if(!pattern.test(s))throw Error('Template Flutter berbeda: '+pattern);return s.replace(pattern,value)}
try {
 const result=spawnSync(flutter,['create','--org','id.daysheet','--project-name','nadi','--platforms','android','--no-pub','nadi'],{cwd:scratch,stdio:'inherit',shell:process.platform==='win32'});
 if(result.error||result.status!==0)throw Error('Flutter create gagal. Pasang Flutter SDK stabil dan tambah PATH.');
 const generated=path.join(scratch,'nadi','android');
 const app=path.join(generated,'app'), main=path.join(app,'src','main');
 cpSync(path.join(templates,'MainActivity.kt'),path.join(main,'kotlin','id','daysheet','nadi','MainActivity.kt'));
 mkdirSync(path.join(main,'res','xml'),{recursive:true});
 cpSync(path.join(templates,'nadi_file_paths.xml'),path.join(main,'res','xml','nadi_file_paths.xml'));
 for(const dir of ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi']){
  const folder=path.join(main,'res','mipmap-'+dir);mkdirSync(folder,{recursive:true});
  cpSync(path.join(templates,'icon-192.png'),path.join(folder,'ic_launcher.png'));
 }
 patch(path.join(main,'AndroidManifest.xml'),s=>{
   s=replace(s,/<application/, `<uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <application android:allowBackup="false" android:usesCleartextTraffic="false"`);
   s=replace(s,/android:label="nadi"/,'android:label="Nadi"');
   return replace(s,/<\/application>/,`  <provider android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.nadi.files" android:exported="false" android:grantUriPermissions="true">
          <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/nadi_file_paths" />
        </provider>
        <meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="nadi_updates" />
    </application>`);
 });
 const gradle=path.join(app,'build.gradle.kts');
 patch(gradle,s=>{
  s='import java.util.Properties\n'+s;
  s=replace(s,/\bandroid\s*\{/,`val nadiKeyFile = rootProject.file("key.properties")
val nadiKeyProps = Properties()
if (nadiKeyFile.exists()) nadiKeyFile.inputStream().use { nadiKeyProps.load(it) }
if (System.getenv("NADI_RELEASE_BUILD") == "1" && !nadiKeyFile.exists()) {
    throw GradleException("Release memerlukan key.properties")
}
if (file("google-services.json").exists()) apply(plugin = "com.google.gms.google-services")

android {
    signingConfigs {
        if (nadiKeyFile.exists()) {
            create("release") {
                keyAlias = nadiKeyProps.getProperty("keyAlias")
                keyPassword = nadiKeyProps.getProperty("keyPassword")
                storeFile = file(nadiKeyProps.getProperty("storeFile"))
                storePassword = nadiKeyProps.getProperty("storePassword")
            }
        }
    }`);
  s=replace(s,/minSdk\s*=\s*flutter\.minSdkVersion/,'minSdk = 29');
  return replace(s,/signingConfig\s*=\s*signingConfigs\.getByName\("debug"\)/,'signingConfig = signingConfigs.getByName(if (nadiKeyFile.exists()) "release" else "debug")');
 });
 patch(path.join(generated,'settings.gradle.kts'),s=>replace(s,/plugins\s*\{/, 'plugins {\n    id("com.google.gms.google-services") version "4.4.4" apply false'));
 // Copy only on complete success. Keep Flutter-generated Gradle wrapper.
 cpSync(generated,dest,{recursive:true});
 const metadata=path.join(scratch,'nadi','.metadata');if(existsSync(metadata))cpSync(metadata,path.join(mobile,'.metadata'));
 console.log('Platform Android siap. Lanjut: cd mobile, flutter pub get, flutter run.');
} finally {rmSync(scratch,{recursive:true,force:true})}
