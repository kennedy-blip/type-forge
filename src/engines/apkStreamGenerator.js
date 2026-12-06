import { zipSync } from 'fflate'
import { sha256Hex } from './sha256.js'
const encode=value=>new TextEncoder().encode(value)
export async function createBootstrapPackage({version='1.0.0-build.44',packageName='com.typeforge.app',appUrl=''}={}){
  const readme=`TYPE FORGE — WEB APP BOOTSTRAP PACKAGE\n\nThis is a ZIP-structured bootstrap, not an installable Android APK. It will not install through Android Package Installer.\n\nTo use Type Forge offline, first open the web app while online and choose “Install app” in your browser. The installed PWA caches the studio and bundled fonts for offline use.\n\nAn installable Android APK requires a configured Android SDK build. No signed APK is included in this package.\n\nVersion: ${version}\nApplication id: ${packageName}\n`
  const shortcut={format:'type-forge-web-shortcut-v1',name:'Type Forge',packageName,version,launchUrl:appUrl||null,installable:false,reason:'Web bootstrap only; no Android binary is present.'}
  const files={ 'README-INSTALL.txt':encode(readme),'shortcut.json':encode(JSON.stringify(shortcut,null,2)),'build-info.json':encode(JSON.stringify({version,packageName,artifactType:'bootstrap-zip-not-apk',createdAt:new Date().toISOString()},null,2)) }
  const lines=[];for(const [name,bytes] of Object.entries(files))lines.push(`${await sha256Hex(bytes)}  ${name}`)
  files['checksum-manifest.sha256']=encode(lines.join('\n')+'\n')
  return zipSync(files,{level:6})
}
