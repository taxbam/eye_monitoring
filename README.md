# 눈 건강 및 환경 모니터링 시스템

## 1. 작품 개요

라즈베리파이나 윈도우 컴퓨터로 눈 깜빡임과 주변 환경을 모니터링할 수 있게 웹으로 알려주는 시스템입니다.

1. 컴퓨터로 작업하다 보면 작업에 집중해 눈의 수분이 말라 눈 건강이 악화되는 경우가 많습니다. 이를 방지하기 위해 Haar Cascade로 카메라에 사람 얼굴이 인식되면, 미리 눈을 뜬 건지 감은 건지만 알려주도록 학습시킨 YOLOv8n-cls 모델이 얼굴을 분석해서 눈을 떴는지 감았는지를 알려줍니다. 이전 프레임은 눈을 감았고 이번 프레임은 눈을 떴다면 눈 깜빡임으로 기록하고, 사람이 인식된 30초간 기록된 눈 깜빡임을 MQTT로 송신합니다. 사람이 인식되지 않으면 측정 시간은 흐르지 않습니다. 눈 깜빡임이 8회 미만이라면 GPIO6에 연결된 LED를 켜고, 8회 이상이라면 LED를 끕니다.
2. 모니터의 밝기와 주변의 밝기가 많이 차이나는 경우 동공의 수축과 이완이 반복되어 피로감과 자극이 심해질 수 있습니다. 조도 센서 2개로 모니터의 밝기(검은 빨대로 감싸 주변 방해 없이 모니터의 밝기만 측정)와 주변 환경의 밝기를 측정하고, 두 밝기의 차이를 MQTT로 송신합니다. 밝기 차이가 크면 LED를 켜서 주의를 줍니다.
3. 방의 온도와 습도를 측정하여 MQTT로 송신하고, 계절에 맞는 적정 온도와 습도에 비해 얼마나 차이 나는지 저장합니다.
4. Flask에서 모니터링 대시보드를 제공하고, MQTT에서 송신한 데이터를 차트에 표시합니다.

## 1.2 시스템 구조

![시스템 구조도](docs/report-images/image1.png)

## 1.3 실행 방법

### Python 환경 설치

프로젝트 폴더에서 가상환경을 만들고 의존성을 설치합니다.

#### Windows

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

#### Raspberry Pi OS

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

### Mosquitto 설치 및 설정

Mosquitto는 Python 패키지가 아니므로 별도로 설치해야 합니다.

- **Windows:** Mosquitto 설치 프로그램으로 설치합니다.
- **Raspberry Pi OS:** 다음 명령으로 설치합니다.

  ```bash
  sudo apt install -y mosquitto
  ```

이 프로젝트는 Python 클라이언트가 MQTT 기본 포트 `1883`을 사용하고, 브라우저 그래프가 MQTT over WebSockets 포트 `9001`을 사용합니다. 두 포트를 열도록 Mosquitto 설정 파일(예: `mosquitto.conf`)을 만들거나 수정합니다. `mqtt.py`는 브로커 주소로 `localhost`를 사용하므로, 기본 설정에서는 Mosquitto와 `mqtt.py`를 같은 컴퓨터에서 실행해야 합니다.

```conf
listener 1883
listener 9001
protocol websockets
allow_anonymous true
```

이 설정은 인증을 사용하지 않습니다. 신뢰할 수 있는 로컬 네트워크에서만 사용하고, 인터넷에 포트를 공개하지 마세요. Mosquitto 설치 폴더가 PATH에 등록되어 있으면 프로젝트 폴더에서 브로커를 실행합니다.

```bash
mosquitto -c mosquitto.conf -v
```

Windows에서 `mosquitto` 명령을 찾을 수 없으면 설치 폴더의 `mosquitto.exe`를 직접 실행합니다. Raspberry Pi OS에서 Mosquitto 서비스가 이미 실행 중이라면, 위 명령으로 별도 실행하기 전에 `sudo systemctl stop mosquitto`로 서비스를 중지하세요. 브로커를 서비스로 운영하려면 같은 설정을 시스템 Mosquitto 설정에 적용하고 서비스를 재시작하면 됩니다.

### 프로그램 실행

Mosquitto 브로커를 실행한 상태에서 프로젝트 폴더의 서로 다른 터미널에서 아래 명령을 실행합니다.

**터미널 1 - 눈 감지 및 MQTT 데이터 발행**

```bash
python mqtt.py
```

**터미널 2 - 웹 대시보드**

```bash
python app.py
```

브라우저에서 [`http://localhost:8080`](http://localhost:8080)을 열고 **Connect**를 눌러 MQTT 그래프를 연결합니다. Raspberry Pi에서 실행한다면 `localhost` 대신 Pi의 IP 주소로 접속합니다. `app.py`는 포트 `8080`, 브라우저의 MQTT 연결은 포트 `9001`을 사용하므로, 다른 기기에서 접속할 경우 두 포트의 방화벽 허용 여부를 확인하세요.

## 2. 구현 방법

### 2.1 하드웨어 부분

| 부품 | 수량 및 연결 |
| --- | --- |
| 카메라 | 1개, USB |
| 조도 센서 | 2개, MCP3202의 CH0 및 CH1 |
| MCP3202 | 1개, GPIO9(SPI0_MISO), GPIO10(SPI0_MOSI), GPIO11(SPI0_SCLK), GPIO12 |
| LED | 2개, GPIO5 및 GPIO6 |
| 온습도 센서 | 1개, SDA1(GPIO2), SCL1(GPIO3) |

![하드웨어 구성](docs/report-images/image2.png)

### 2.2 소프트웨어 부분

![소프트웨어 구성](docs/report-images/image3.png)

#### 2.2.1 이미지를 받아 눈의 상태를 알려주는 YOLO 모델 (`best.pt`)

Haar Cascade로 얼굴 부분만 잘라내 전달하므로, 객체를 탐지하지 않고 클래스 확률만 빠르게 내는 YOLOv8n-cls 모델을 사용합니다. YOLOv8n-cls 모델에 Roboflow 사이트에서 받은 데이터셋과 직접 촬영한 이미지 2,000장을 학습시켜 사용합니다. 학습된 `best.pt`는 저장소 루트에 포함되어 있으며, `eyeDetect.py`와 같은 폴더에서 불러오므로 별도 다운로드 없이 실행할 수 있습니다.

#### 2.2.2 장치와 센서를 제어하는 파이썬 코드 (`circuit.py`)

온도를 리턴하는 함수, 습도를 리턴하는 함수, 밝기를 측정해 리턴하는 함수, LED를 선택해서 키고 끄는 함수로 구성되어 있습니다.

#### 2.2.3 웹브라우저 접속과 요청을 처리하는 플라스크 앱 (`app.py`)

웹페이지에 접속하면 `index.html`을 렌더링해서 보내줍니다.

#### 2.2.4 모니터링 웹페이지 (`index.html`)

MQTT 브로커에 연결하는 버튼과 차트 4개로 구성된 웹페이지입니다.

#### 2.2.5 카메라를 제어하는 파이썬 코드 (`camera.py`)

라즈베리파이에 연결된 카메라를 열어 초기화하는 함수, 프레임에서 한 장을 읽어 보내주는 함수, 카메라 자원을 해제하는 함수로 구성됩니다.

#### 2.2.6 센서값을 MQTT 브로커에게 전송하는 파이썬 코드 (`mqtt.py`)

얼굴이 감지된 30초 측정 구간마다 눈 깜빡임 횟수를 MQTT 브로커에게 전송합니다. 라즈베리파이에서 HTU21D 센서가 감지되면 온도와 습도, 모니터와 주변의 밝기 차이도 함께 전송합니다.

#### 2.2.7 눈 깜빡임을 측정하는 파이썬 코드 (`eyeDetect.py`)

`camera.py`에서 읽어온 프레임에서 얼굴 부분만 Haar Cascade로 인식하여 잘라내고, 이를 YOLOv8-cls 모델로 눈을 감은 건지 뜬 건지 판별합니다. 이전 프레임에서 눈을 감았고 이번 프레임에서 눈을 떴다면 눈 깜빡임을 1 증가시킵니다. 얼굴이 인식된 30초간 눈 깜빡임 횟수를 계산하고 콜백을 통해 `mqtt.py`로 전달합니다.

#### 2.2.8 차트를 그리는 자바스크립트 (`myChart.js`)

차트를 그리고 적정선을 표시합니다.

#### 2.2.9 MQTT 브로커 메시지를 받는 자바스크립트 (`mqttio.js`)

MQTT 브로커로부터 메시지를 받아 차트에 데이터를 넣는 함수를 호출합니다.

## 3. 실행 과정 및 결과

### 3.1 초기 화면

페이지에 접속하면 브로커 연결 버튼과 빈 차트 4개가 있는 웹페이지가 출력됩니다.

![초기 화면](docs/report-images/image4.png)

### 3.2 MQTT 연결 후 측정

MQTT 브로커에 연결한 뒤 카메라에 사람이 인식되면 30초 후에 그동안 눈을 깜빡인 횟수와 밝기 차이, 온도와 습도가 MQTT 브로커에 전송되고 이를 차트에 그립니다.

![측정 데이터 대시보드](docs/report-images/image5.png)

### 3.3 눈 깜빡임 측정 결과

카메라 프레임마다 Haar Cascade로 얼굴 부분만 자르고 YOLO 모델로 눈을 감은 건지 뜬 건지 판단합니다. 이전 프레임에 눈을 감았고 이번 프레임에 눈을 떴다면 눈 깜빡임 횟수를 증가시켜 측정합니다. 측정된 눈 깜빡임 횟수가 8회 미만이라면 빨간색 LED를 켜서 사용자에게 주의를 주고, 8회 이상이라면 LED를 끕니다.

![눈 깜빡임 측정 결과](docs/report-images/image6.png)

### 3.4 밝기 차이 측정 결과

검은 빨대로 감싼 조도 센서에서 모니터의 밝기를 측정하고, 브레드보드에 직접 연결된 조도 센서로 주변의 밝기를 측정하여 두 값을 빼서 계산합니다. 밝기 차이가 300 이상 나면 초록색 LED를 켜서 사용자에게 주의를 주고, 차이가 300 미만이면 LED를 끕니다.

![밝기 차이 측정 결과](docs/report-images/image7.png)

### 3.5 온도와 습도 측정 결과

온습도 센서에서 측정한 값을 받아 차트에 표시합니다.

![온도 및 습도 측정 결과](docs/report-images/image8.png)

### 3.6 결과 페이지

![최종 결과 페이지](docs/report-images/image9.png)
