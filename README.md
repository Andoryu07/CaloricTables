# Kalorník

A Czech calorie and nutrition diary for Android. It works without an account and without the internet, all data stays in the phone.

## Download

Open [Releases](https://github.com/Andoryu07/CaloricTables/releases) on the phone, tap the `.apk` file and confirm the installation. Android 8 or newer is needed. A newer version installs over the old one and keeps the data.

## What it can do

- **Diary** with six meals, a daily calorie goal, proteins, carbohydrates and fat, copying meals from the day before
- **566 built-in foods and Czech dishes**, more products by name or **barcode** from Open Food Facts, own foods, recipes and a quick entry of calories only
- **40 nutrients**: sugars, fibre, salt, kinds of fat, cholesterol, caffeine, vitamins and minerals compared with EU reference values
- **Water** with quick buttons, drinks from the diary count too
- **Supplements** with doses, times and nutrients that add to the day
- **Activity** with estimated energy, **weight** and charts for 7, 30 and 90 days
- **Goals** calculated from body data or set by hand
- **Streaks, a calendar and 24 achievements**
- **Reminders** for meals, water, supplements and the streak
- Light and dark mode, backup to a file and restore

## Run locally

```
npm install
npm run dev
```

The app runs at http://localhost:5180. Checks: `npm test`, `npm run lint`, `npm run build`.

## How it is made

React, TypeScript, Vite and Material UI, wrapped into an Android app with Capacitor. Data is kept in IndexedDB (Dexie).

| Folder                              | Content                                                   |
| ----------------------------------- | --------------------------------------------------------- |
| `source/logic`                      | calculations without a user interface, covered by tests   |
| `source/database`                   | the database in the phone and changes of its data         |
| `source/data`                       | built-in foods, achievements, activities, Open Food Facts |
| `source/components`, `source/pages` | screens                                                   |
| `source/native`                     | vibrations and reminders                                  |
| `source/translations/cs.ts`         | Czech texts                                               |
| `android`                           | the Android project                                       |

### Foods

`data/foods.txt` is the list of built-in foods. Basic foods take their values from USDA FoodData Central (`data/usda.json`), dishes are calculated from typical recipes and some Czech products use values usual on labels. After a change run `npm run foods`.

### Icons

After a change of `public/icon.svg` run `node scripts/buildIcons.mjs`.

## Releasing a new version

Every push to `main` is checked, built and tried on an Android emulator by GitHub Actions.

1. Once only: create the signing key with `scripts/createSigningKey.ps1` and save it to the repository secrets as the script says. Keep the key safe, Android accepts updates only with the same one.
2. Raise `version` in `package.json` and push. The APK appears in Releases.

Until the key is set, only a test version is published.

## Data sources

[USDA FoodData Central](https://fdc.nal.usda.gov) (public domain) and [Open Food Facts](https://openfoodfacts.org) (ODbL). The app is not a medical device.
