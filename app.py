from flask import Flask, render_template
app = Flask(__name__)

# 자바스크립트 코드나 이미지 파일 등에 대해
# 브라우저에게 캐시에 저장한 파일을 사용하지 않도록 지시
app.config['SEND_FILE_MAX_AGE_DEFAULT']=0

# localhost:8080/로 접근하면 index.html을 렌더링해서 보내줌
@app.route('/')
def indexPage():
	return render_template('index.html')

# app.py를 직접 실행하면 웹서버를 연다.
if __name__ == "__main__":
	app.run(host='0.0.0.0', port=8080, debug=True)