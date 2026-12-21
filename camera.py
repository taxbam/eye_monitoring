import os

import cv2

cameraCapture = None  # OpenCV의 VideoCapture 객체 참조

def init(cameraId=0, width=640, height=480, bufferSize=1):
	global cameraCapture  # 전역 변수 cameraCapture 사용 선언

	if cameraCapture is not None:  # 카메라가 이미 오픈 되어 있으면
		release()  # 기존 카메라 해제

	if os.name == "nt":  # Windows
		cameraCapture = cv2.VideoCapture(cameraId, cv2.CAP_DSHOW)
	else:  # Raspberry Pi/Linux
		cameraCapture = cv2.VideoCapture(cameraId, cv2.CAP_V4L2)

	try:
		cameraCapture.set(cv2.CAP_PROP_BUFFERSIZE, bufferSize)  # 버퍼 크기 설정
	except Exception:
		pass  # 버퍼 크기 설정 미지원 시 무시
	cameraCapture.set(cv2.CAP_PROP_FRAME_WIDTH, width)   # 프레임 가로 크기 설정
	cameraCapture.set(cv2.CAP_PROP_FRAME_HEIGHT, height)  # 프레임 세로 크기 설정

	if not cameraCapture.isOpened():  # 카메라 열기 실패 시
		cameraCapture = None  # 전역 변수 초기화
		raise RuntimeError(f"카메라 열기 실패: cameraId={cameraId}")

def read():
	if cameraCapture is None:  # 카메라 미초기화 시
		return None  # None 반환
	isFrameRead, frame = cameraCapture.read()  # 프레임 1장 읽기
	return frame if isFrameRead else None  # 실패 시 None 반환

def release():
	global cameraCapture  # 전역 변수 사용 선언
	if cameraCapture is not None:  # 카메라가 열려있으면
		cameraCapture.release()  # 카메라 자원 해제
		cameraCapture = None  # 전역 변수 초기화
