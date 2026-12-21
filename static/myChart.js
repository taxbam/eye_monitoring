// 그래프에 표시할 최근 측정값의 최대 개수
const labelSize = 21;

// 계절별 적정 온도, 습도 기준값
const seasonTargets = {
	spring: { temp: 21.0, humidity: 50.0 },
	summer: { temp: 26.0, humidity: 55.0 },
	autumn: { temp: 21.0, humidity: 50.0 },
	winter: { temp: 20.0, humidity: 40.0 },
};

const tempTolerance = 2.0;     // 적정 온도와 2도 차이까진 적정 범위로 설정
const humidityTolerance = 5.0; // 적정 습도와 5% 차이까진 적정 범위로 설정

// 월을 기준으로 계절을 계산함
function getCurrentSeason(date = new Date()) {
	const month = date.getMonth() + 1;
	if (month >= 3 && month <= 5) return "spring";
	if (month >= 6 && month <= 8) return "summer";
	if (month >= 9 && month <= 11) return "autumn";
	return "winter";
}

const currentSeason = getCurrentSeason(); // 현재 날짜를 기준으로 계절을 구함
const currentTarget = seasonTargets[currentSeason]; // 해당 계절의 온도, 습도 기준값을 가져옴

// 각 측정 항목의 캔버스, 표시 이름, 색상 및 기준 범위를 설정
const charts = {
	blink: { // 눈 깜빡임 차트의 설정
		canvasId: "canvas", // 눈 깜빡임 차트를 그릴 캔버스 ID
		label: "30초간 눈 깜빡임 횟수", // 측정 데이터 선의 이름
		borderColor: "rgb(255, 99, 132)", // 측정 데이터 선의 색상
		yTitle: "눈 깜빡임 횟수(회)", // y축 제목
		suggestedMax: 20, // y축의 최대값으로 제안(더 큰 값이 들어오면 최대값이 변함)
		threshold: 8, // 눈 깜빡임 기준선 값(8이상이면 적정 수치)
	},
	light: { // 밝기 차이 차트의 설정
		canvasId: "light-canvas", // 밝기 차이 차트를 그릴 캔버스 ID
		label: "모니터의 밝기 - 주변의 밝기", // 측정 데이터 선의 이름
		borderColor: "rgb(153, 102, 255)", // 측정 데이터 선의 색상
		yTitle: "밝기 차이", // y축 제목
		suggestedMin: -500, // y축의 최소값으로 제안
		suggestedMax: 500, // y축의 최대값으로 제안
		target: 0, // 밝기 차이의 목표값
		tolerance: 300, // 밝기 차이의 허용 범위(-300~300)
	},
	temperature: { // 온도 차트의 설정
		canvasId: "temperature-canvas", // 온도 차트를 그릴 캔버스 ID
		label: "방 온도", // 측정 데이터 선의 이름
		borderColor: "rgb(255, 159, 64)", // 측정 데이터 선의 색상
		yTitle: "온도(°C)", // y축 제목
		target: currentTarget.temp, // 현재 계절의 목표 온도
		tolerance: tempTolerance, // 목표 온도의 허용 범위
		suggestedMin: currentTarget.temp - tempTolerance - 3, // 목표 최소값보다 3도 낮은 값을 y축 최소값으로 제안
		suggestedMax: currentTarget.temp + tempTolerance + 3, // 목표 최대값보다 3도 높은 값을 y축 최대값으로 제안
	},
	humidity: { // 습도 차트의 설정
		canvasId: "humidity-canvas", // 습도 차트를 그릴 캔버스 ID
		label: "방 습도", // 측정 데이터 선의 이름
		borderColor: "rgb(54, 162, 235)", // 측정 데이터 선의 색상
		yTitle: "습도(%)", // y축 제목
		target: currentTarget.humidity, // 현재 계절의 목표 습도
		tolerance: humidityTolerance, // 목표 습도의 허용 범위
		suggestedMin: currentTarget.humidity - humidityTolerance - 10, // 목표 하한보다 10% 낮은 값을 y축 최소값으로 제안
		suggestedMax: currentTarget.humidity + humidityTolerance + 10, // 목표 상한보다 10% 높은 값을 y축 최대값으로 제안
	},
};

// 설정에 따라 실제 Chart.js 그래프와 기준선을 생성
function createChart(chartSettings) {
	const datasets = [{ // 모든 그래프에서 사용하는 데이터셋
		label: chartSettings.label, // 측정 데이터 선의 이름을 설정
		backgroundColor: chartSettings.borderColor, // 선 아래쪽 채우기 색상을 지정
		borderColor: chartSettings.borderColor, // 측정 데이터 선의 색상을 지정
		borderWidth: 2, // 측정 데이터 선의 두께를 지정
		data: [], // 수신한 측정값을 여기에 추가
		fill: false, // 측정 데이터 선 아래를 채우지 않음
		tension: 0.4, // 선의 곡선 정도를 지정
		order: 1, // 데이터 선의 그리기 순서를 지정
	}];

	// 눈 깜빡임 그래프에는 기준선과 기준선 위쪽의 초록색 영역을 표시
	if (chartSettings.threshold !== undefined) { // 눈 깜빡임 차트처럼 기준값이 설정된 경우에만 추가
		datasets.push({ // 눈 깜빡임 기준선을 데이터셋 목록에 추가
			label: `기준선 (${chartSettings.threshold}회)`, // 기준선 범례에 기준 횟수를 표시
			data: Array(labelSize).fill(chartSettings.threshold), // 모든 표시 위치에 같은 기준값을 둠
			borderColor: "green", // 기준선 색상을 초록색으로 지정
			backgroundColor: "rgba(34, 197, 94, 0.22)", // 기준선 영역 채우기에 사용할 색상
			borderWidth: 2, // 기준선 두께를 지정
			borderDash: [6, 6], // 기준선을 점선으로 표시
			pointRadius: 0, // 기준선 데이터 점은 표시하지 않음
			tension: 0, // 기준선이 굽지 않도록 직선으로 표시
			fill: "end", // 기준선에서 차트 영역 끝까지 색을 채움
			order: 2, // 기준선의 그리기 순서를 2번째로 지정
		});
	}

	// 온도, 습도, 밝기 그래프에는 목표값의 허용 범위를 초록색으로 표시
	if (chartSettings.target !== undefined && chartSettings.tolerance !== undefined) { // 목표값과 허용 오차가 모두 지정된 경우에만 범위를 추가
		const upper = chartSettings.target + chartSettings.tolerance; // 적정 범위의 상한을 계산
		const lower = chartSettings.target - chartSettings.tolerance; // 적정 범위의 하한을 계산
		const lowerIndex = datasets.length + 1; // 하한 데이터셋이 추가될 배열 위치를 계산

		// 상한선 데이터셋을 하한선까지 채워 허용 범위를 표시
		datasets.push({ // 허용 범위의 상한선을 데이터셋 목록에 추가
			label: `적정 상한 (${upper})`, // 상한값을 범례에 표시
			data: Array(labelSize).fill(upper), // 모든 표시 위치에 상한값을 둠
			borderColor: "rgba(34, 197, 94, 0.7)", // 상한선 색상을 반투명 초록색으로 지정함
			backgroundColor: "rgba(34, 197, 94, 0.22)", // 상한과 하한 사이를 채울 색상 지정
			borderWidth: 1.5, // 상한선 두께를 지정
			borderDash: [4, 4], // 상한선을 점선으로 표시
			pointRadius: 0, // 상한선 데이터 점은 표시하지 않음
			tension: 0, // 상한선을 직선으로 표시
			fill: lowerIndex, // 이 선과 하한 데이터셋 사이를 채움
			order: 3, // 상한 데이터셋의 그리기 순서를 3번째로 지정
		});

		// 허용 범위의 하한선
		datasets.push({ // 허용 범위의 하한선을 데이터셋 목록에 추가
			label: `적정 하한 (${lower})`, // 하한값을 범례에 표시
			data: Array(labelSize).fill(lower), // 모든 표시 위치에 하한값을 설정
			borderColor: "rgba(34, 197, 94, 0.7)", // 하한선 색상
			borderWidth: 1.5, // 하한선 두께
			borderDash: [4, 4], // 하한선을 점선으로 표시
			pointRadius: 0, // 하한선 데이터 점은 표시하지 않음
			tension: 0, // 하한선을 직선으로 표시
			fill: false, // 하한선 자체 아래쪽은 채우지 않음
			order: 4, // 하한 데이터셋의 그리기 순서를 4번째로 지정
		});
	}

	const chart = new Chart( // Chart.js 차트를 새로 생성
		document.getElementById(chartSettings.canvasId).getContext("2d"), // 설정된 캔버스의 2D 그리기 컨텍스트를 가져옴
		{
			type: "line", // 선 그래프를 생성
			data: { // 차트에 표시할 라벨과 데이터셋을 설정
				labels: Array.from({ length: labelSize }, (_, index) => index), // 측정 위치에 사용할 초기 X축 라벨을 만듬
				datasets, // 측정값과 기준선 데이터셋을 차트에 전달
			},
			options: { // 차트의 반응형 동작과 축 모양을 설정
				responsive: false, // 캔버스 크기를 화면 크기에 맞춰 자동 변경하지 않음
				scales: { // X축과 Y축의 표시 방식을 설정
					x: {
						title: { display: true, text: "측정 횟수" }, // X축 제목을 표시
					},
					y: {
						beginAtZero: chartSettings.threshold !== undefined, // 기준선 차트는 Y축이 0부터 시작하도록 설정
						suggestedMin: chartSettings.suggestedMin, // Y축 최소 범위의 제안값을 적용
						suggestedMax: chartSettings.suggestedMax, // Y축 최대 범위의 제안값을 적용
						title: { display: true, text: chartSettings.yTitle }, // 차트별 Y축 제목을 표시
					},
				},
			},
		},
	);

	return { chart, tick: 0 }; // 차트 인스턴스와 X축 라벨에 쓸 순번을 반환
}

// 설정된 모든 측정 항목의 그래프를 초기화
function drawChart() { // charts 객체에 정의된 모든 그래프를 생성
	Object.keys(charts).forEach((name) => {
		charts[name].state = createChart(charts[name]); // 해당 설정으로 차트를 만들고 상태에 저장
	});
}

// 유효한 측정값을 추가하고 최근 labelSize개 값만 그래프에 유지
function addData(name, value) { // 지정된 차트에 새 측정값을 추가
	if (!Number.isFinite(value)) { // 값이 유한한 숫자인지 확인
		return;
	}

	const chartState = charts[name].state; // 이름에 해당하는 차트 인스턴스와 상태를 가져옴
	const data = chartState.chart.data.datasets[0].data; // 첫 번째 데이터셋의 측정값 배열을 가져옴
	const labels = chartState.chart.data.labels; // X축 라벨 배열을 가져옴

	if (data.length < labelSize) { // 아직 표시할 데이터가 최대 개수에 도달하지 않았으면
		data.push(value); // 새 값을 배열 끝에 추가
	} else { // 최대 개수에 도달한 경우
		data.push(value); // 새 측정값을 추가
		data.shift(); // 가장 오래된 측정값을 제거
		labels.push(chartState.tick); // 새 측정값의 X축 라벨을 끝에 추가
		labels.shift(); // 가장 오래된 X축 라벨을 제거
	}

	if (charts[name].threshold !== undefined) { // 기준선이 있는 차트인지 확인
		const thresholdData = chartState.chart.data.datasets[1].data; // 기준선 데이터 배열을 가져옴
		thresholdData.push(charts[name].threshold); // 기준값을 추가
		thresholdData.shift(); // 가장 오래된 기준값을 제거해 데이터 개수를 맞춤
	}

	if (charts[name].target !== undefined && charts[name].tolerance !== undefined) { // 목표값과 허용 오차가 있는 차트인지 확인
		const upper = charts[name].target + charts[name].tolerance; // 허용 범위의 상한을 계산
		const lower = charts[name].target - charts[name].tolerance; // 허용 범위의 하한을 계산

		const upperData = chartState.chart.data.datasets[1].data; // 상한선 데이터 배열을 가져옴
		upperData.push(upper); // 새 위치에 상한값을 추가
		upperData.shift(); // 가장 오래된 상한값을 제거

		const lowerData = chartState.chart.data.datasets[2].data; // 하한선 데이터 배열을 가져옴
		lowerData.push(lower); // 새 위치에 하한값을 추가
		lowerData.shift(); // 가장 오래된 하한값을 제거
	}

	chartState.tick = (chartState.tick + 1) % 100; // 다음 X축 라벨 순번을 계산하고 0~99 범위로 반복
	chartState.chart.update(); // 변경된 데이터를 반영해 차트를 다시 그림
}

function addChartData(value) { // MQTT 브로커에게 받은 깜빡임 횟수를 blink 차트에 전달
	addData("blink", value);
}

function addTemperatureData(value) { // MQTT 브로커에게 받은 온도값을 temperature 차트에 전달
	addData("temperature", value);
}

function addHumidityData(value) { // MQTT 브로커에게 받은 습도값을 humidity 차트에 전달
	addData("humidity", value);
}

function addLightData(value) { // MQTT 브로커에게 받은 밝기 차이를 light 차트에 전달
	addData("light", value);
}