let client = null; // MQTT 브로커와 통신할 클라이언트 객체를 저장할 변수

// 브로커 IP로 MQTT 브로커와 연결하고 콜백함수 등록
function connect() { // connect 버튼을 누르면 MQTT 브로커와 연결함
        const brokerIp = document.getElementById("broker").value; // 입력칸에서 브로커 IP를 가져옴
        client = new Paho.MQTT.Client(
                brokerIp, // 접속할 MQTT 브로커의 IP
                9001, // MQTT 웹소켓 포트번호
                "blink-chart-" + Date.now() // 연결마다 새로운 클라이언트 ID를 생성함
        );
        client.onConnectionLost = onConnectionLost; // 연결이 끊겼을 때 실행할 콜백 함수를 등록
        client.onMessageArrived = onMessageArrived; // 메시지를 받았을 때 실행할 콜백 함수를 등록
        client.connect({ onSuccess: onConnect }); // 브로커에 연결하고 성공하면 onConnect 함수를 실행
} // connect 함수의 끝입니다.

// 연결되면 데이터를 보내주는 토픽을 구독
function onConnect() { // 브로커에 연결 되면 필요한 토픽을 구독
        client.subscribe("blink_count"); // 눈 깜빡임 횟수 토픽을 구독
        client.subscribe("light"); // 밝기 차이 토픽을 구독
        client.subscribe("room/temperature"); // 방 온도 토픽을 구독
        client.subscribe("room/humidity"); // 방 습도 토픽을 구독
}

// 클라이언트가 존재하고 연결되어 있다면 연결을 끊음
function disconnect() { // disconnect 버튼을 누르면 실행
        if (client !== null && client.isConnected()) { // 클라이언트가 있고 브로커에 연결되어 있다면
                client.disconnect(); // MQTT 브로커 연결을 종료
        }
}

// 연결이 정상적으로 끊기지 않으면 에러 메시지 출력
function onConnectionLost(responseObject) {
        if (responseObject.errorCode !== 0) { 
                console.error("MQTT 연결이 끊겼습니다:", responseObject.errorMessage); // 오류 내용을 출력
        }
}

// 받은 데이터를 토픽별로 구분해서 그래프에 전달함
function onMessageArrived(msg) { // MQTT 메시지를 받을 때마다 실행
        if (msg.destinationName === "blink_count") { // 깜빡임 횟수 토픽이면
            addChartData(Number(msg.payloadString)); // 데이터를 숫자로 바꿔 깜빡임 그래프에 추가
        } else if (msg.destinationName === "room/temperature") { // 온도 토픽이면
            addTemperatureData(Number(msg.payloadString)); // 온도 값을 숫자로 바꿔 온도 그래프에 추가
        } else if (msg.destinationName === "room/humidity") { // 습도 토픽이면
            addHumidityData(Number(msg.payloadString)); // 습도 값을 숫자로 바꿔 습도 그래프에 추가
        } else if (msg.destinationName === "light") { // 밝기 차이 토픽이면
            addLightData(Number(msg.payloadString)); // 밝기 차이를 숫자로 바꿔 밝기 그래프에 추가
        }
}