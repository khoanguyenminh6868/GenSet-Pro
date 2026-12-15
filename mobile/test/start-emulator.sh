#!/usr/bin/env bash
# Dựng và bật máy ảo Android trên runner Ubuntu của GitHub (job android và firefox dùng chung). Chạy trong mobile/: bash test/start-emulator.sh
# Máy ảo chết hoặc không lên thì dừng ngay kèm log, không ngồi chờ thiết bị.
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules
sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
mkdir -p shots "$HOME/.android/avd"
export ANDROID_AVD_HOME="$HOME/.android/avd" # avdmanager và emulator phải nhìn cùng một chỗ
SDK=$ANDROID_HOME; IMG="system-images;android-35;google_apis;x86_64"
yes | $SDK/cmdline-tools/latest/bin/sdkmanager --install "$IMG" emulator platform-tools > /dev/null
echo no | $SDK/cmdline-tools/latest/bin/avdmanager create avd -n t -k "$IMG" -d pixel_7
nohup $SDK/emulator/emulator -avd t -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect -memory 4096 > shots/emu.log 2>&1 &
EMU=$!
A=$SDK/platform-tools/adb
for i in $(seq 1 100); do
  [ "$(timeout 10 $A shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && UP=1 && break
  kill -0 $EMU 2>/dev/null || { echo "Máy ảo thoát sớm"; break; }
  [ $((i % 5)) = 0 ] && echo "$(date +%T) chờ máy ảo khởi động, lượt $i/100"
  sleep 4
done
[ "$UP" = 1 ] || { echo "Máy ảo không khởi động"; tail -40 shots/emu.log; ls -la "$ANDROID_AVD_HOME"; exit 1; }
