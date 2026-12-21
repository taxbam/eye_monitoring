import paho.mqtt.client as mqtt  # MQTT 클라이언트 라이브러리를 가져옴
import eyeDetect  # 얼굴과 눈 상태를 분석하는 모듈을 가져옴
from pathlib import Path


def detectCircuit():
	modelPath = Path("/proc/device-tree/model")
	if not modelPath.is_file():  # 라즈베리파이 모델 정보가 없으면
		return None

	modelName = modelPath.read_bytes().decode("utf-8", errors="ignore").lower()
	if "raspberry pi" not in modelName:  # 라즈베리파이가 아니면
		return None

	import circuit
	if not circuit.hasHTU21D():  # HTU21D 센서가 I2C에서 확인되지 않으면
		return None
	circuit.init()  # 센서가 확인된 뒤에만 GPIO, I2C, SPI 회로를 초기화
	return circuit


circuit = detectCircuit()
if circuit is None:
	print("HTU21D 센서가 확인되지 않아 센서 및 GPIO 기능을 비활성화합니다.")
else:
	print("HTU21D 센서가 확인되어 센서 및 GPIO 기능을 활성화합니다.")

ip = "localhost"  # 현재 브로커는 이 컴퓨터에 설치되어 있음

client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
client.connect(ip, 1883)  # 브로커에 연결


# 눈 깜빡임 횟수가 오면 다양한 정보를 MQTT 브로커에게 전달하는 함수
def publishData(blinkCount):
	client.publish("blink_count", str(blinkCount))

	if circuit is not None:
		# 눈 깜빡임이 8회 미만이면 GPIO6에 연결된 LED를 키고 8회 이상이면 LED를 끔
		if blinkCount < 8:
			circuit.controlLED(6, 1)
		else:
			circuit.controlLED(6, 0)

		temperature = circuit.getTemperature(circuit.sensor)  # HTU21D 센서에서 온도를 읽음
		humidity = circuit.getHumidity(circuit.sensor)  # HTU21D 센서에서 상대 습도를 읽음

		monitorLight = circuit.getLight(circuit.mcpChannel0)  # MCP3202 채널 0의 밝기를 읽음
		ambientLight = circuit.getLight(circuit.mcpChannel1)  # MCP3202 채널 1의 밝기를 읽음
		lightDifference = monitorLight - ambientLight  # 밝기 차이를 계산함

		# 밝기 차이가 300보다 크면 GPIO5에 연결된 LED를 킴
		if abs(lightDifference) > 300:
			circuit.controlLED(5, 1)
		else:  # 밝기 차이가 300 이하인 경우 LED를 끔
			circuit.controlLED(5, 0)
		client.publish("room/temperature", str(temperature))  # 온도를 문자열로 바꿔 MQTT 브로커에게 전송
		client.publish("room/humidity", str(humidity))  # 습도를 문자열로 바꿔 MQTT 브로커에게 전송
		client.publish("light", str(lightDifference))  # 조도 차이를 문자열로 바꿔 MQTT 브로커에게 전송


def processMqtt():  # MQTT 네트워크 이벤트를 처리하는 함수를 정의함
	result = client.loop(timeout=0)  # 대기하지 않고 MQTT 네트워크 루프를 한 번 처리함
	if result != mqtt.MQTT_ERR_SUCCESS:  # 처리 결과가 성공이 아닌지 확인함
		raise RuntimeError(f"MQTT loop failed: error={result}")  # 실패 결과를 예외로 알림
try:
    # 눈 깜빡임을 측정하는 파이썬 코드 실행
	eyeDetect.main(
		onBlinkCount=publishData,  # 깜빡임 횟수를 전달받을 콜백으로 데이터를 전송함
		onFrame=processMqtt,  # 프레임 처리마다 MQTT 루프를 호출할 콜백을 지정함
	)
finally:
	client.disconnect()  # 정상 종료 또는 예외 발생 후 MQTT 브로커 연결을 끊음