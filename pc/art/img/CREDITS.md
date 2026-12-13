# 그림 출처

| 파일 | 내용 | 출처 | 저작권 |
|---|---|---|---|
| `space_dark.jpg` | 황소자리 암흑 성운 Dobashi 4173 '빛과 어둠' (허블 우주 망원경, 1280 x 1024 바탕화면 크기) | https://esahubble.org/images/potw1434a/ | 출처 표기: ESA/Hubble & NASA — CC BY 4.0 |

두 사진은 배경과 행성에만 쓰고, 조종석, 운석, 적은 코드로 직접 그렸다.

| 파일 | 내용 | 출처 | 저작권 |
|---|---|---|---|
| `earth.jpg` | NASA '블루 마블' 서반구 지구 (투명 배경 PNG 1280 x 1280 축소본을 검은 배경 JPG 로 바꿈) | https://commons.wikimedia.org/wiki/File:Earth_Western_Hemisphere_transparent_background.png | 퍼블릭 도메인 (NASA) |

## three.js (pc/lib)
- three.module.min.js, GLTFLoader.js, BufferGeometryUtils.js : three.js r170 (MIT License, https://threejs.org)
- 3D 조종석 모델을 그리는 데 사용. GLTFLoader.js 의 import 경로만 "./BufferGeometryUtils.js" 로 바꿈

## 조종석 3D 모델 (pc/art/model)
- This work is based on "Spacefighter Cockpit (Wasp Interdictor)" (https://sketchfab.com/3d-models/spacefighter-cockpit-wasp-interdictor-db4aa67fe1164ec088083d7dac2d273f) by Comrade1280 (https://sketchfab.com/comrade1280) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- 바꾼 점 : 유리 재질을 숨김 (그 뒤로 우주가 보이게), metallicRoughness PNG 3장을 JPEG 로 줄임 (32MB -> 19MB)

## 적 3D 모델 (pc/art/enemy, 단계 순서)
- 1단계 : This work is based on "Scifi Drone" (https://sketchfab.com/3d-models/scifi-drone-290de0f82e9e4e4b9a8ae6524311a8db) by Doverlock (https://sketchfab.com/Doverlock) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- 2단계 : This work is based on "Luminaris Starship" (https://sketchfab.com/3d-models/luminaris-starship-b8001c7cf83240f383ccdbe75094e468) by iggy-design (https://sketchfab.com/iggy-design) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- 3단계 : This work is based on "Spaceship Free 001" (https://sketchfab.com/3d-models/spaceship-free-001-9a81a5167c474530881e55127e275c6c) by Andrey Sannikov (https://sketchfab.com/ritordp) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- 4단계 : This work is based on "ship of the aliens?" (https://sketchfab.com/3d-models/ship-of-the-aliens-3cc3d3dd422f4a189a554bedb39dc302) by jackzerobear159 (https://sketchfab.com/jackzerobear159) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- 바꾼 점 : 텍스처 크기를 줄이고 (baseColor 1024, 나머지 512) 투명을 안 쓰는 PNG 는 JPEG 로 (4개 합쳐 약 41MB -> 3.8MB). 모양은 그대로
