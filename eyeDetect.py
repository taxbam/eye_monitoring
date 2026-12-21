from pathlib import Path
import time

import cv2
from ultralytics import YOLO
import camera

cascadeDir = cv2.data.haarcascades  # haar cascades의 폴더 경로입니다.

faceCascadePath = f"{cascadeDir}/haarcascade_frontalface_default.xml"  # 얼굴 검출에 사용할 파일

modelPath = Path(__file__).with_name("best.pt")  # YOLO모델(best.pt)가 위치한 경로
confidenceThreshold = 0.25  # 분류 결과의 최소 신뢰도
imageSize = 224  # YOLO 모델에 입력할 이미지 크기
facePadding = 0.1  # haar cascades에서 인식한 얼굴 영역에 더할 여백 비율
openEye = 1  # 눈 뜸 상태에 해당하는 값
closedEye = 0  # 눈 감음 상태에 해당하는 값

faceClassifier = cv2.CascadeClassifier(faceCascadePath)  # 얼굴 검출용 haar cascades를 불러옴

if faceClassifier.empty():  # 만약 haar cascades 파일이 없다면
	raise FileNotFoundError(f"얼굴 Haar Cascade를 불러올 수 없습니다: {faceCascadePath}")  # 예외 메시지를 보냄


# 프레임에서 얼굴 위치를 검출하는 함수
def detectFaces(image):
	grayImage = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)  # Haar Cascade로 판별하기 위해 흑백 이미지로 변경
	# 흑백 이미지에서 얼굴을 찾아 얼굴의 좌표 목록을 반환
	return faceClassifier.detectMultiScale(
		grayImage,  # 흑백 이미지
		scaleFactor=1.1,  # 이미지 피라미드에서 단계별로 크기를 줄이는 비율
		minNeighbors=5,  # 검출 후보 주변에 필요한 이웃 후보 수
		minSize=(80, 80),  # 검출할 얼굴 영역의 최소 너비와 높이
	)


# 검출된 얼굴 좌표에 여백을 더해 얼굴 이미지 목록을 만듦
def getFaceCrops(image, faces):
	faceCrops = []  # 잘라낸 얼굴 이미지를 저장할 배열

	for x, y, w, h in faces:  # 인식된 모든 얼굴의 크롭 이미지를 배열에 추가
		x1 = max(0, int(x - w * facePadding))  # 왼쪽 여백을 더하고 이미지 밖으로 나가지 않게 함
		y1 = max(0, int(y - h * facePadding))  # 위쪽 여백을 더하고 이미지 밖으로 나가지 않게 함
		x2 = min(image.shape[1], int(x + w * (1 + facePadding)))  # 오른쪽 여백을 더하고 이미지 밖으로 나가지 않게 함
		y2 = min(image.shape[0], int(y + h * (1 + facePadding)))  # 아래쪽 여백을 더하고 이미지 밖으로 나가지 않게 함
		faceCrops.append(image[y1:y2, x1:x2].copy())  # 얼굴 영역을 배열에 저장
	
	return faceCrops  # 모든 얼굴 영역 이미지를 반환


# YOLO 분류 결과에서 신뢰도 기준을 통과한 눈 상태만 반환하는 함수
def getEyeState(result, conf=confidenceThreshold):
	if result.probs is None:  # 분류 확률이 없으면
		return None  # None을 반환해 눈 깜빡임을 판단하지 않음

	if float(result.probs.top1conf) < conf:  # 가장 높은 분류 신뢰도가 기준보다 낮으면
		return None  # None을 반환해 눈 깜빡임을 판단하지 않음

	if int(result.probs.top1) == openEye:  # 가장 높은 확률의 클래스가 눈 뜸이면
		return "OPEN_EYE"  # 눈 뜸 상태를 반환
	return "CLOSED_EYE"  # 아니면 눈 감음 상태를 반환


# 카메라 프레임을 분석하여 얼굴이 감지된 30초 동안의 눈 깜빡임 수를 전달하는 함수
def main(onBlinkCount=None, onFrame=None):
	if not modelPath.is_file():  # YOLO 모델 파일이 존재하는지 확인
		raise FileNotFoundError(f"YOLO 모델을 찾을 수 없습니다: {modelPath}")  # 예외 메시지를 보냄

	model = YOLO(str(modelPath))  # YOLO 모델(best.pt)을 불러옴

	camera.init(cameraId=0, bufferSize=1)  # 카메라 모듈을 통해 기본 카메라를 초기화
	blinkCount = 0  # 30초 동안 감지한 깜빡임 수를 저장할 변수
	intervalElapsed = 0  # 얼굴이 감지된 동안 지난 시간을 저장할 변수
	previousEyeState = None  # 직전 프레임에서 가장 큰 얼굴의 눈 상태를 저장

	try:
		while True:
			image = camera.read()  # 카메라 모듈에서 프레임을 읽음
			if image is None:  # 프레임 읽기에 실패했으면
				continue  # 프레임을 가져오는 것 부터 다시 시작
			if onFrame is not None:  # 프레임마다 처리할 콜백 함수가 있다면
				onFrame()  # 콜백 함수를 실행
			frameProcessingStart = time.monotonic()  # 얼굴 검출 프레임의 처리 시작 시각을 기록
			faces = detectFaces(image)  # 현재 프레임에서 얼굴 위치를 갱신
			largestFace = max(faces, key=lambda face: face[2] * face[3]) if len(faces) else None  # haar cascades에서 인식한 얼굴 중 가장 큰 얼굴만 선택
			faceCrop = getFaceCrops(image, [largestFace])[0] if largestFace is not None else None  # 가장 큰 얼굴 이미지를 자르고 얼굴이 없으면 None으로 설정

			currentEyeState = None  # 현재 프레임에서 가장 큰 얼굴의 눈 상태를 저장할 변수
			if faceCrop is not None: # 얼굴이 감지되었으면
				result = model.predict(
					source=faceCrop,  # 얼굴 크롭 이미지를 사용함
					imgsz=imageSize,  # 이미지 크기를 지정함
					conf=confidenceThreshold,  # 신뢰도 기준 설정 
					device="cpu",  # 추론 장치를 CPU로 지정
					verbose=False,  # 예측 진행 로그를 출력하지 않음
				)[0]  # 예측 결과 중 첫번째만 가져옴
				currentEyeState = getEyeState(result) # 현재 눈 상태를 저장
				intervalElapsed += time.monotonic() - frameProcessingStart  # 얼굴이 감지된 동안 지난 시간을 기록

			if previousEyeState == "CLOSED_EYE" and currentEyeState == "OPEN_EYE": # 눈이 감음 상태에서 뜬 상태로 바뀌었다면
				blinkCount += 1 # 눈 깜빡임을 1 증가시킴
			previousEyeState = currentEyeState # 이전 눈 상태를 현재 눈 상태로 최신화함

			if intervalElapsed >= 30:  # 측정 구간이 30초 이상이면
				if onBlinkCount is not None:  # 깜빡임 수 콜백 함수가 있으면
					onBlinkCount(blinkCount)  # 눈 깜빡임 수를 콜백 함수에 전달
				blinkCount = 0  # 눈 깜빡임 수를 초기화
				intervalElapsed = 0  # 누적 시간을 초기화
	finally:
		camera.release()  # 프로그램이 끝나면 카메라를 해제함