#!/usr/bin/env bash
# Installs the APK on a running emulator, goes through the first screens and fails when the app does not work.
set -euo pipefail

apk="$1"
package="io.github.andoryu07.calorictables.test"

screen_text() {
  # A failed dump would leave the previous screen in the file.
  adb shell rm -f /sdcard/screen.xml
  adb shell uiautomator dump /sdcard/screen.xml > /dev/null 2>&1 || true
  adb shell cat /sdcard/screen.xml 2> /dev/null || true
}

wait_for() {
  for _ in $(seq 1 40); do
    if screen_text | grep -qF "$1"; then
      echo "Found: $1"
      return 0
    fi
    sleep 2
  done
  local details
  details="$(screen_text | grep -oE '(text|content-desc)="[^"]+"' | head -40 || true)
$(adb logcat -d -t 400 | grep -iE "AndroidRuntime|Capacitor|chromium" | tail -30 || true)"
  echo "::error::The screen never showed: $1%0A${details// -p > emulator.png || true
  exit 1
}

tap() {
  local bounds
  bounds="$(screen_text | tr '>' '\n' | grep -E "(text|content-desc)=\"$1\"" | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | head -1 | grep -oE '[0-9]+' | tr '\n' ' ')"
  read -r left top right bottom <<< "$bounds"
  adb shell input tap $(((left + right) / 2)) $(((top + bottom) / 2))
}

adb install -r "$apk"
adb shell monkey -p "$package" -c android.intent.category.LAUNCHER 1 > /dev/null
wait_for "Vítej v Kalorníku"
tap "Přeskočit a nastavit později"
wait_for "Pitný režim"
tap "Přidat 200 ml"
wait_for "200 ml / 2 l"
tap "Doplňky"
wait_for "Přidat doplněk"
adb shell input keyevent KEYCODE_BACK
wait_for "200 ml / 2 l"
adb logcat -c

# The data must survive closing the app.
adb shell am force-stop "$package"
adb shell monkey -p "$package" -c android.intent.category.LAUNCHER 1 > /dev/null
started="$SECONDS"
wait_for "200 ml / 2 l"
echo "::notice::The saved water was back $((SECONDS - started)) s after opening the app again."
sleep 2
adb exec-out screencap -p > emulator.png

if adb logcat -d | grep -q "FATAL EXCEPTION"; then
  echo "::error::The app crashed"
  adb logcat -d | grep -A 30 "FATAL EXCEPTION" | head -60
  exit 1
fi
echo "The app works on the emulator."
\n'/%0A}"
  adb exec-out screencap -p > emulator.png || true
  exit 1
}

tap() {
  local bounds
  bounds="$(screen_text | tr '>' '\n' | grep -E "(text|content-desc)=\"$1\"" | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | head -1 | grep -oE '[0-9]+' | tr '\n' ' ')"
  read -r left top right bottom <<< "$bounds"
  adb shell input tap $(((left + right) / 2)) $(((top + bottom) / 2))
}

adb install -r "$apk"
adb shell monkey -p "$package" -c android.intent.category.LAUNCHER 1 > /dev/null
wait_for "Vítej v Kalorníku"
tap "Přeskočit a nastavit později"
wait_for "Pitný režim"
tap "Přidat 200 ml"
wait_for "200 ml / 2 l"
tap "Doplňky"
wait_for "Přidat doplněk"
adb shell input keyevent KEYCODE_BACK
wait_for "200 ml / 2 l"
adb logcat -c

# The data must survive closing the app.
adb shell am force-stop "$package"
adb shell monkey -p "$package" -c android.intent.category.LAUNCHER 1 > /dev/null
started="$SECONDS"
wait_for "200 ml / 2 l"
echo "::notice::The saved water was back $((SECONDS - started)) s after opening the app again."
sleep 2
adb exec-out screencap -p > emulator.png

if adb logcat -d | grep -q "FATAL EXCEPTION"; then
  echo "::error::The app crashed"
  adb logcat -d | grep -A 30 "FATAL EXCEPTION" | head -60
  exit 1
fi
echo "The app works on the emulator."
