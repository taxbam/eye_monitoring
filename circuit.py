import RPi.GPIO as GPIO
from adafruit_htu21d import HTU21D
import busio
import digitalio
import board
import adafruit_mcp3xxx.mcp3202 as MCP #mcp3008로 할 시 CH0값과 CH1값이 확연히 차이나는데도 거의 동일하게 나오는 오류가 있어 mcp3202로 바꿈
from adafruit_mcp3xxx.analog_in import AnalogIn


sensor = None
mcpChannel0 = None
mcpChannel1 = None


def getTemperature(sensor) : # 센서로부터 온도 값 수신 함수
	return float(sensor.temperature) # HTU21D 장치로부터 온도 값 읽기

def getHumidity(sensor) : # 센서로부터 습도 값 수신 함수
	return float(sensor.relative_humidity) # HTU21D 장치로부터 습도 값 읽기


def hasHTU21D():
	i2c = busio.I2C(board.SCL, board.SDA)  # 센서 검색용 I2C 버스
	locked = False
	try:
		if not i2c.try_lock():
			raise RuntimeError("I2C 버스를 잠글 수 없습니다")
		locked = True
		return 0x40 in i2c.scan()
	finally:
		if locked:
			i2c.unlock()
		i2c.deinit()


def init():
	global sensor, mcpChannel0, mcpChannel1

	GPIO.setmode(GPIO.BCM)
	GPIO.setwarnings(False)

	i2c = busio.I2C(board.SCL, board.SDA)
	sensor = HTU21D(i2c)  # I2C 버스에서 HTU21D 장치를 제어하는 객체 리턴

	spi = busio.SPI(clock=board.SCK, MISO=board.MISO, MOSI=board.MOSI)
	cs = digitalio.DigitalInOut(board.D12)  # board.D12는 GPIO 12번 핀을 의미

	mcp = MCP.MCP3202(spi, cs)
	mcpChannel0 = AnalogIn(mcp, MCP.P0)
	mcpChannel1 = AnalogIn(mcp, MCP.P1)

	GPIO.setup(6, GPIO.OUT)
	GPIO.setup(5, GPIO.OUT)

def getLight(mcpChannel):
	# AnalogIn.value는 16비트 값이므로 MCP3202의 12비트 값으로 변환
	return int(mcpChannel.value // 16)


# LED 번호와 boolean을 받아 해당 LED를 키거나 끄는 함수
def controlLED(led , on_off):
	GPIO.output(led, on_off)