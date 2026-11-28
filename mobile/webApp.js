import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import { WEB_ASSETS, WEB_BUNDLE_VERSION } from './webAssets';

export async function prepareWebApp() {
  if (!FileSystem.documentDirectory) {
    throw new Error('Uygulama dosyaları için kalıcı depolama alanı bulunamadı.');
  }

  const root = `${FileSystem.documentDirectory}lupos-web/`;
  const indexUri = `${root}index.html`;
  const markerUri = `${root}bundle-version`;
  const [indexInfo, markerInfo] = await Promise.all([
    FileSystem.getInfoAsync(indexUri),
    FileSystem.getInfoAsync(markerUri),
  ]);

  if (indexInfo.exists && markerInfo.exists) {
    const currentVersion = await FileSystem.readAsStringAsync(markerUri);
    if (currentVersion === WEB_BUNDLE_VERSION) return indexUri;
  }

  const directoryInfo = await FileSystem.getInfoAsync(root);
  if (directoryInfo.exists) {
    await FileSystem.deleteAsync(root, { idempotent: true });
  }
  await FileSystem.makeDirectoryAsync(root, { intermediates: true });

  const directories = new Set();
  for (const file of WEB_ASSETS) {
    const parent = file.path.includes('/')
      ? file.path.slice(0, file.path.lastIndexOf('/'))
      : '';
    if (parent) directories.add(parent);
  }

  for (const directory of [...directories].sort()) {
    await FileSystem.makeDirectoryAsync(`${root}${directory}/`, {
      intermediates: true,
    });
  }

  for (const file of WEB_ASSETS) {
    const asset = await Asset.fromModule(file.module).downloadAsync();
    if (!asset.localUri) {
      throw new Error(`Uygulama dosyası indirilemedi: ${file.path}`);
    }
    await FileSystem.copyAsync({
      from: asset.localUri,
      to: `${root}${file.path}`,
    });
  }

  await FileSystem.writeAsStringAsync(markerUri, WEB_BUNDLE_VERSION);
  return indexUri;
}
