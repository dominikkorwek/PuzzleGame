/**
 * Jawne require() — Metro zawsze włącza te pliki do bundla release.
 * require.context na katalog z assetami bywa pusty w APK, wtedy biblioteka bundled znika.
 */
export const BUNDLED_PREPARED_PHOTO_MODULES: Record<string, number> = {
  'prepared_1.jpg': require('../../assets/prepared_photos/prepared_1.jpg'),
  'prepared_2.jpg': require('../../assets/prepared_photos/prepared_2.jpg'),
  'prepared_3.jpg': require('../../assets/prepared_photos/prepared_3.jpg'),
  'prepared_4.jpg': require('../../assets/prepared_photos/prepared_4.jpg'),
  'prepared_5.jpg': require('../../assets/prepared_photos/prepared_5.jpg'),
  'prepared_6.jpg': require('../../assets/prepared_photos/prepared_6.jpg'),
  'prepared_7.jpg': require('../../assets/prepared_photos/prepared_7.jpg'),
  'prepared_8.jpg': require('../../assets/prepared_photos/prepared_8.jpg'),
  'prepared_9.jpg': require('../../assets/prepared_photos/prepared_9.jpg'),
  'prepared_10.jpg': require('../../assets/prepared_photos/prepared_10.jpg'),
  'prepared_11.jpg': require('../../assets/prepared_photos/prepared_11.jpg'),
  'prepared_12.jpg': require('../../assets/prepared_photos/prepared_12.jpg'),
  'prepared_13.jpg': require('../../assets/prepared_photos/prepared_13.jpg'),
  'prepared_14.jpg': require('../../assets/prepared_photos/prepared_14.jpg'),
  'prepared_15.jpg': require('../../assets/prepared_photos/prepared_15.jpg'),
  'prepared_16.jpg': require('../../assets/prepared_photos/prepared_16.jpg'),
  'prepared_17.jpg': require('../../assets/prepared_photos/prepared_17.jpg'),
  'prepared_18.jpg': require('../../assets/prepared_photos/prepared_18.jpg'),
  'prepared_19.jpg': require('../../assets/prepared_photos/prepared_19.jpg'),
  'prepared_20.jpg': require('../../assets/prepared_photos/prepared_20.jpg'),
};
