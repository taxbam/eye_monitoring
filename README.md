# Eye Monitoring

카메라로 얼굴과 눈 상태를 분석하고, 30초 동안의 깜빡임 횟수를 MQTT로 전송합니다. 웹 페이지에서 MQTT 데이터를 실시간 그래프로 확인할 수 있습니다. 라즈베리파이에서 HTU21D 센서를 감지하면 온도·습도·조도 센서와 GPIO LED도 사용합니다.

## 준비물

- Python 3.10 이상
- USB 카메라 또는 라즈베리파이 카메라
- Mosquitto MQTT 브로커
- 프로젝트 루트의 `best.pt` 모델 파일
- (선택) Raspberry Pi, HTU21D, MCP3202 및 GPIO에 연결한 LED/센서 회로

`mqtt.py`는 `best.pt`를 `eyeDetect.py`와 같은 폴더에서 찾습니다. 모델 파일이 없으면 실행되지 않습니다.

## Python 환경 설치

프로젝트 폴더에서 가상환경을 만들고 의존성을 설치합니다.

### Windows

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

PowerShell에서 스크립트 실행이 제한되면 현재 창에서 다음 명령을 실행한 뒤 가상환경을 활성화합니다.

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

### Raspberry Pi OS

먼저 I2C와 SPI를 `sudo raspi-config`의 **Interface Options**에서 활성화하고 재부팅합니다. 카메라 및 GPIO 장치가 동작하는지 확인한 뒤 Python 환경을 설정합니다.

```bash
sudo apt update
sudo apt install -y python3-venv python3-full
python3 -m venv --system-site-packages .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

라즈베리파이 모델/OS에 따라 PyTorch 및 OpenCV 설치 가능 여부가 다를 수 있습니다. `pip install`이 실패하면 사용 중인 Raspberry Pi 모델, OS 버전, Python 버전에 맞는 PyTorch 설치 방법을 확인하세요.

## Mosquitto 설치 및 설정

Mosquitto는 Python 패키지가 아니므로 별도로 설치해야 합니다.

- **Windows:** Mosquitto 설치 프로그램으로 설치합니다.
- **Raspberry Pi OS:** `sudo apt install -y mosquitto`로 설치합니다.

이 프로젝트는 Python 클라이언트가 MQTT 기본 포트 `1883`을 사용하고, 브라우저 그래프가 MQTT over WebSockets 포트 `9001`을 사용합니다. 두 포트를 열도록 Mosquitto 설정 파일(예: `mosquitto.conf`)을 만들거나 수정합니다.
`mqtt.py`는 브로커 주소로 `localhost`를 사용하므로, 기본 설정에서는 Mosquitto와 `mqtt.py`를 같은 컴퓨터에서 실행해야 합니다.

```conf
listener 1883
listener 9001
protocol websockets
allow_anonymous true
```

이 설정은 인증을 사용하지 않습니다. 신뢰할 수 있는 로컬 네트워크에서만 사용하고, 인터넷에 포트를 공개하지 마세요. Mosquitto 설치 폴더가 PATH에 등록되어 있으면 프로젝트 폴더에서 브로커를 실행합니다.

```text
mosquitto -c mosquitto.conf -v
```

Windows에서 `mosquitto` 명령을 찾을 수 없으면 설치 폴더의 `mosquitto.exe`를 직접 실행합니다. Raspberry Pi OS에서 Mosquitto 서비스가 이미 실행 중이라면, 위 명령으로 별도 실행하기 전에 `sudo systemctl stop mosquitto`로 서비스를 중지하세요. 브로커를 서비스로 운영하려면 같은 설정을 시스템 Mosquitto 설정에 적용하고 서비스를 재시작하면 됩니다.

## 실행

Mosquitto 브로커를 실행한 상태에서 프로젝트 폴더의 **서로 다른 터미널**에서 아래 명령을 실행합니다.

터미널 1 - 눈 감지 및 MQTT 데이터 발행:

```bash
python mqtt.py
```

터미널 2 - 웹 대시보드:

```bash
python app.py
```

브라우저에서 `http://localhost:8080`을 열고 **Connect**를 눌러 MQTT 그래프를 연결합니다. Raspberry Pi에서 실행한다면 `localhost` 대신 Pi의 IP 주소로 접속합니다. `app.py`는 포트 `8080`, 브라우저의 MQTT 연결은 포트 `9001`을 사용하므로, 다른 기기에서 접속할 경우 두 포트의 방화벽 허용 여부를 확인하세요. 그래프 페이지는 Paho MQTT 및 Chart.js를 CDN에서 불러오므로 브라우저의 인터넷 연결도 필요합니다.

## 하드웨어 자동 감지

`mqtt.py`는 Raspberry Pi에서만 `circuit.py`를 불러옵니다. I2C 주소 `0x40`의 HTU21D가 검색되면 GPIO, I2C, SPI 회로를 초기화하고 센서 데이터를 발행합니다. 그 외의 환경에서는 회로 기능을 건너뛰고 눈 깜빡임 데이터만 발행합니다.

HTU21D 검색으로 MCP3202와 LED의 연결 여부까지 확인할 수는 없습니다. 해당 회로를 사용할 경우 배선이 올바른지 확인하세요. 기본 카메라 ID는 `0`입니다.
