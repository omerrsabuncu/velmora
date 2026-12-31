// Velmora • Koru | S12 Canvas 2D. Sadece istemci çizimi.
// Sabit harita ve oyun durumuna hiçbir giriş yazılmaz. Oturum veya ağ RNG'si kullanılmaz.
const Koru = (() => {
  'use strict'
  const atlas = {"coords":{},"drift":{}}
  // Yeni set: [sayfa, x, y, en, boy, kök x, kök y, dünya genişliği, tür, ayak, ışık?]. boyama/kes.py üretir.
  const U=/*UC*/{"yeldegirmeni":[0,4,4,429,700,0.4988,0.8789,300,"b",0.998,[0.587,0.579,"#ffa548"]],"mzcit":[0,439,4,251,216,0.498,0.7888,197,"b",0.988],"mzyan":[0,696,4,59,287,0.4831,0.9621,42,"b",0.932],"mzdirek":[0,761,4,95,272,0.5,0.9323,62,"b",0.979],"mzkapi":[0,862,4,287,220,0.4965,0.7888,205,"b",0.993],"mz1":[0,1155,4,186,284,0.4946,0.8717,92,"b",0.989],"mz2":[0,1347,4,157,282,0.5064,0.8968,90,"b",0.936],"mz3":[0,1510,4,184,217,0.4973,0.8348,94,"b",0.984],"mz4":[0,1700,4,264,241,0.4962,0.7888,148,"b",0.992],"mz5":[0,4,710,145,289,0.5,0.902,80,"b",0.986],"mz6":[0,155,710,270,181,0.4963,0.7888,132,"b",0.985],"mz7":[0,431,710,201,274,0.4975,0.8569,118,"b",0.985],"mz8":[0,638,710,246,216,0.498,0.7888,132,"b",0.988],"mz9":[0,890,710,224,265,0.5,0.8341,108,"b",0.991],"mz10":[0,1120,710,194,279,0.5077,0.9113,94,"b",0.644],"mz11":[0,1320,710,209,266,0.4976,0.8467,116,"b",0.986],"mzfener":[0,1535,710,220,260,0.5,0.834,100,"b",0.991],"mese":[0,4,1005,436,400,0.5,0.9595,330,"a",0.275],"hus":[0,446,1005,275,400,0.4836,0.9669,250,"a",0.356],"cam":[0,727,1005,270,406,0.4352,0.9551,230,"a",0.5],"akcaagac":[0,1003,1005,439,398,0.5057,0.9627,330,"a",0.251],"karlicam":[0,1448,1005,308,399,0.5276,0.9479,240,"a",0.5],"sogut":[0,4,1417,390,395,0.5115,0.9334,330,"a",0.5],"kuruagac":[0,400,1417,399,398,0.4962,0.9464,310,"a",0.396],"yanikagac":[0,805,1417,289,399,0.5588,0.9511,240,"a",0.5],"palmiye":[0,1100,1417,320,398,0.3438,0.9559,240,"a",0.406],"kule":[0,1426,1417,277,414,0.4982,0.869,190,"b",0.989],"kurttasi":[0,1709,1417,284,389,0.4982,0.857,150,"b",0.989],"ates":[1,4,4,351,356,0.4986,0.8064,170,"b",0.991],"odun":[1,361,4,342,271,0.4722,0.7888,170,"b",0.939],"avcicadir":[1,709,4,401,310,0.4963,0.7888,235,"b",0.988],"kurkaraba":[1,1116,4,335,257,0.4776,0.7888,200,"b",0.955],"cam2":[1,1457,4,300,451,0.4817,0.9551,225,"a",0.5],"camyasli":[1,4,461,398,440,0.4862,0.9408,320,"a",0.485],"yosunkaya":[1,408,461,370,290,0.4986,0.7888,200,"k",0.992],"cali":[1,784,461,289,271,0.4844,0.8173,105,"s",0.865],"egrelti":[1,1079,461,291,271,0.5103,0.802,105,"s",0.931],"ardic":[1,1376,461,295,245,0.4678,0.7888,110,"s",0.929],"mavicicek":[1,1677,461,246,255,0.5183,0.8268,80,"s",0.907],"kutuk":[1,4,907,284,259,0.4947,0.7888,115,"b",0.989],"dal":[1,294,907,273,222,0.4908,0.7888,120,"b",0.967],"mantarlar":[1,573,907,256,222,0.5176,0.7888,85,"s",0.926],"kozalak":[1,835,907,275,231,0.5036,0.7888,85,"s",0.978],"tekkaya":[1,1116,907,275,224,0.5164,0.7888,120,"k",0.953],"uctas":[1,1397,907,254,194,0.4862,0.7928,90,"k",0.799],"fenerdirek":[1,1657,907,182,295,0.4451,0.8926,75,"b",0.879,[0.775,0.481,"#ffa548"]],"tabela":[1,1845,907,178,290,0.4944,0.8812,85,"b",0.978],"sandik":[1,4,1208,251,234,0.498,0.7902,75,"b",0.988],"fici":[1,261,1208,167,251,0.494,0.8714,62,"b",0.976],"hedef":[1,434,1208,217,269,0.5,0.8432,80,"b",0.982],"cit":[1,657,1208,290,223,0.4983,0.7888,125,"b",0.99],"yanardag":[1,953,1208,395,365,0.5,0.7888,360,"b",0.995,[0.397,0.534,"#ffa548"]],"cuceocak":[1,1354,1208,370,385,0.4986,0.8113,320,"b",0.992,[0.416,0.649,"#ffa548"]],"obsidyen":[1,4,1599,320,364,0.4984,0.8265,250,"b",0.997],"ejder":[1,330,1599,315,409,0.5,0.8485,230,"b",0.994],"lavkemer":[1,651,1599,397,381,0.4975,0.7947,320,"b",0.995,[0.511,0.743,"#ffa548"]],"maden":[1,1054,1599,336,336,0.3899,0.8468,230,"b",0.774],"yanik2":[1,1396,1599,322,412,0.5497,0.9472,260,"a",0.5],"yanik3":[2,4,4,390,414,0.5385,0.9364,300,"a",0.5],"bazalt":[2,400,4,354,378,0.5071,0.8193,270,"k",0.975],"lavgol":[2,760,4,255,167,0.4784,0.52,150,"s",0.745,[0.437,0.374,"#ffa548"]],"lavkaya":[2,1021,4,248,208,0.5323,0.7906,135,"k",0.887,[0.548,0.442,"#ffa548"]],"bazaltkaya":[2,1275,4,218,211,0.4794,0.8039,110,"k",0.959],"karatas":[2,1499,4,226,170,0.4867,0.8346,95,"k",0.628],"kucukobsid":[2,1731,4,236,257,0.4958,0.8197,120,"b",0.992],"kucukbazalt":[2,4,424,262,264,0.4981,0.8057,125,"k",0.989],"korkutuk":[2,272,424,246,241,0.4959,0.8012,120,"b",0.984],"kordal":[2,524,424,263,240,0.4506,0.8045,125,"b",0.901],"korcali":[2,793,424,261,237,0.4655,0.8154,105,"s",0.847],"kulot":[2,1060,424,261,219,0.4866,0.7957,95,"s",0.866],"bakirates":[2,1327,424,186,276,0.4946,0.868,85,"b",0.989,[0.473,0.232,"#ffa548"]],"runtas":[2,1519,424,228,280,0.4978,0.8409,105,"b",0.987],"demirsandik":[2,1753,424,231,227,0.5022,0.8011,85,"b",0.987],"bakirfici":[2,4,710,158,235,0.5,0.8837,68,"b",0.873],"cevher":[2,168,710,254,203,0.4862,0.7888,110,"b",0.965,[0.472,0.276,"#ffa548"]],"ray":[2,428,710,262,202,0.4122,0.52,140,"s",0.786],"tapinak":[2,696,710,403,380,0.4988,0.7916,620,"b",0.993],"kralbasi":[2,1105,710,393,345,0.4987,0.7888,360,"b",0.997],"dikilitas_":[2,1504,710,272,394,0.4982,0.8638,150,"b",0.996],"colkapi":[2,4,1110,375,369,0.4973,0.7999,330,"b",0.995],"lahit_":[2,385,1110,387,322,0.4922,0.7888,250,"b",0.979],"kervan_":[2,778,1110,324,363,0.4954,0.8249,270,"b",0.991],"palmiyeler":[2,1108,1110,350,390,0.4357,0.9394,330,"a",0.5],"akasya":[2,1464,1110,455,356,0.4505,0.9137,350,"a",0.5],"kizilkaya":[2,4,1506,332,305,0.491,0.7897,290,"k",0.976],"kaktus":[2,342,1506,249,267,0.498,0.8176,100,"b",0.988],"uzunkaktus":[2,597,1506,167,299,0.479,0.8993,90,"b",0.91],"colcali":[2,770,1506,265,261,0.4925,0.8263,105,"s",0.864],"palmiyecik":[2,1041,1506,275,275,0.4818,0.8279,120,"s",0.869],"kumkaya":[2,1322,1506,268,234,0.4981,0.7888,125,"k",0.989],"coltas":[2,1596,1506,235,189,0.4809,0.7888,95,"k",0.962],"oymatas":[3,4,4,266,240,0.5056,0.7888,135,"b",0.974],"altinkup":[3,276,4,248,224,0.5,0.7888,110,"b",0.984],"yesilates":[3,530,4,222,299,0.4977,0.855,95,"b",0.986,[0.495,0.314,"#62f08a"]],"cakal":[3,758,4,216,309,0.4977,0.8635,100,"b",0.986],"bokbocegi":[3,980,4,246,278,0.498,0.8269,125,"b",0.988],"kupler":[3,1232,4,235,285,0.4979,0.8388,100,"b",0.987],"colsandik":[3,1473,4,283,234,0.4965,0.7888,110,"b",0.993],"halilar":[3,1762,4,266,229,0.4944,0.8037,110,"b",0.853],"colcadir":[3,4,319,292,269,0.4983,0.7888,170,"b",0.99],"colot":[3,302,319,260,266,0.4692,0.8258,95,"s",0.9],"mancinik_":[3,568,319,376,362,0.4987,0.796,290,"b",0.992],"dikenli":[3,950,319,324,353,0.4969,0.8194,250,"b",0.994],"karakule":[3,1280,319,354,406,0.4972,0.8283,270,"b",0.994],"silahlik":[3,1640,319,368,371,0.4986,0.8052,230,"b",0.992],"demirates":[3,4,731,188,387,0.4947,0.9048,135,"b",0.989,[0.468,0.207,"#ffa548"]],"karakapi":[3,198,731,380,399,0.5,0.8124,360,"b",0.995],"dikenagac":[3,584,731,338,394,0.5828,0.9421,290,"a",0.5],"bezagac":[3,928,731,333,398,0.4144,0.9435,300,"a",0.5],"sleyt":[3,1267,731,333,346,0.4985,0.8112,260,"k",0.991],"dikencali":[3,1606,731,292,284,0.4743,0.8431,115,"s",0.771],"kizilot":[3,4,1136,250,270,0.49,0.8482,100,"s",0.828],"olucali":[3,260,1136,274,272,0.4599,0.8588,105,"s",0.708],"gelincik":[3,540,1136,218,233,0.5138,0.8215,85,"s",0.963],"sleytkaya":[3,764,1136,269,246,0.5019,0.7888,125,"k",0.981],"karataslar":[3,1039,1136,222,193,0.5293,0.7897,95,"k",0.923],"surparca":[3,1267,1136,269,263,0.4981,0.7997,170,"b",0.989],"gulleler":[3,1542,1136,257,222,0.4981,0.7888,110,"b",0.988],"kilic":[3,1805,1136,205,289,0.4976,0.8616,85,"b",0.985],"kalkan":[3,4,1431,237,240,0.5,0.8061,95,"b",0.992],"mizraklar":[3,247,1431,136,308,0.4485,0.9229,75,"b",0.882],"yirtikbayrak":[3,389,1431,144,309,0.4965,0.9148,95,"b",0.924],"silahsandik":[3,539,1431,250,247,0.498,0.802,85,"b",0.988],"karafici":[3,795,1431,198,268,0.4975,0.8559,66,"b",0.985],"kafesfener":[3,999,1431,198,291,0.3939,0.8952,80,"b",0.778],"tekerlek":[3,1203,1431,234,247,0.4979,0.8148,95,"b",0.987],"cesme_":[3,1443,1431,339,390,0.4985,0.8294,360,"b",0.991],"heykel_":[3,1788,1431,193,419,0.513,0.9131,185,"b",0.953],"kuyu_":[4,4,4,290,374,0.4897,0.8687,165,"b",0.855],"tezgah":[4,300,4,369,360,0.4986,0.7987,255,"b",0.992],"kulube":[4,675,4,385,365,0.4987,0.7928,330,"b",0.992],"demirci_":[4,1066,4,356,382,0.4986,0.817,340,"b",0.992],"tasbank":[4,1428,4,363,262,0.5014,0.7888,180,"b",0.948],"bosagac":[4,4,392,361,287,0.4557,0.7888,240,"b",0.906],"egreltikaya":[4,371,392,374,283,0.4987,0.7888,190,"k",0.992],"porsuk2":[4,751,392,373,403,0.4705,0.9375,320,"a",0.5],"yosunagac":[4,1130,392,369,410,0.5461,0.9424,310,"a",0.474],"yasheykel":[4,1505,392,156,393,0.4904,0.9249,140,"b",0.955],"sovalyelahit":[4,4,808,383,274,0.4987,0.7888,250,"b",0.992],"ucmezar":[4,393,808,343,320,0.4985,0.7896,220,"b",0.991],"mezararaba":[4,742,808,318,317,0.5047,0.8232,190,"b",0.89],"mezarkulube":[4,1066,808,354,364,0.5254,0.8205,310,"b",0.932],"acikmezar":[4,1426,808,386,264,0.4909,0.7888,240,"b",0.795],"avlukaya":[4,4,1178,336,296,0.4911,0.7888,200,"k",0.976],"mezar1":[4,346,1178,199,261,0.4975,0.8513,85,"b",0.985],"mezar2":[4,551,1178,152,270,0.4967,0.8907,78,"b",0.98],"mezar3":[4,709,1178,187,245,0.5,0.8505,84,"b",0.989],"mezar4":[4,902,1178,262,163,0.6183,0.7959,120,"b",0.641],"demircit":[4,1170,1178,269,226,0.5056,0.7888,145,"b",0.974],"mavifener":[4,1445,1178,95,286,0.6105,0.9515,72,"b",0.737],"mumlar":[4,1546,1178,211,193,0.4976,0.7888,90,"b",0.986],"vazo":[4,1763,1178,167,280,0.506,0.9314,72,"b",0.581],"avlubank":[4,4,1480,277,214,0.5054,0.7888,120,"b",0.968],"kova":[4,287,1480,156,264,0.4359,0.9175,62,"b",0.705],"solgun":[4,449,1480,185,207,0.3432,0.8938,55,"s",0.6],"avluodun":[4,640,1480,257,196,0.4883,0.7888,100,"b",0.977],"avlucali":[4,903,1480,263,238,0.4981,0.7888,110,"s",0.989],"avluegrelti":[4,1172,1480,265,246,0.5491,0.8221,105,"s",0.834],"avluot":[4,1443,1480,229,256,0.5153,0.8639,95,"s",0.769],"solukmantar":[4,1678,1480,194,193,0.4768,0.8123,75,"s",0.943],"agliagac":[5,4,4,382,400,0.5641,0.9355,310,"a",0.5],"kozaagac":[5,392,4,297,399,0.5354,0.9498,290,"a",0.5],"kovukagac":[5,695,4,377,403,0.504,0.9369,310,"a",0.5],"agliaraba":[5,1078,4,387,352,0.4819,0.7913,300,"b",0.959],"yumurtayuva":[5,1471,4,384,332,0.5013,0.7888,250,"b",0.987],"aglikutuk":[5,4,413,380,305,0.4947,0.7888,240,"b",0.953],"cam3":[5,390,413,317,401,0.5142,0.9466,240,"a",0.5],"aglikaya":[5,713,413,368,378,0.5068,0.814,220,"k",0.965],"aglikok":[5,1087,413,382,367,0.4869,0.8079,230,"b",0.932],"yumurta":[5,1475,413,264,210,0.4716,0.7888,110,"b",0.867],"koza":[5,1745,413,155,279,0.4968,0.8921,70,"b",0.981],"agsirik":[5,4,820,280,221,0.5214,0.7888,140,"b",0.943],"agkutuk":[5,290,820,270,246,0.4981,0.7888,110,"b",0.989],"agsandik":[5,566,820,241,261,0.4896,0.8225,85,"b",0.971],"agfici":[5,813,820,185,262,0.4946,0.8617,72,"b",0.989],"agcanta":[5,1004,820,231,254,0.474,0.8293,72,"b",0.948],"sonmusates":[5,1241,820,275,190,0.4873,0.7888,100,"b",0.931],"mavimantar":[5,1522,820,245,221,0.4796,0.7912,90,"b",0.951],"kahvemantar":[5,1773,820,233,244,0.4979,0.8134,85,"s",0.987],"orumkaya":[5,4,1088,259,221,0.4749,0.7888,110,"k",0.95],"agtabela":[5,269,1088,193,297,0.456,0.908,85,"b",0.715],"orumcali":[5,468,1088,293,257,0.5392,0.8259,115,"s",0.771],"orumegrelti":[5,767,1088,269,248,0.4963,0.8108,105,"s",0.881],"orumot":[5,1042,1088,280,278,0.4964,0.8276,100,"s",0.864],"orumdal":[5,1328,1088,265,271,0.5377,0.8605,110,"s",0.721],"kizilakca":[5,1599,1088,418,391,0.4737,0.9413,340,"a",0.407],"altinhus":[5,4,1485,296,398,0.5,0.964,250,"a",0.358],"kizilmese":[5,306,1485,402,401,0.5597,0.9354,330,"a",0.478],"kehribarkaya":[5,714,1485,412,342,0.5,0.7888,290,"b",0.995],"kehribararaba":[5,1132,1485,295,292,0.4864,0.8176,200,"b",0.912],"madenciev":[5,1433,1485,392,345,0.4949,0.7888,340,"b",0.985],"yontmatezgah":[6,4,4,344,364,0.5029,0.8151,230,"b",0.988],"samanyigin":[6,354,4,378,371,0.4987,0.7999,230,"b",0.992],"yaprakkaya":[6,738,4,366,327,0.4959,0.7888,220,"k",0.986],"kehribar1":[6,1110,4,245,241,0.498,0.8012,105,"b",0.988],"kehribarsandik":[6,1361,4,232,208,0.5108,0.7896,88,"b",0.953],"elmasepeti":[6,1599,4,192,234,0.4635,0.8511,74,"b",0.917],"kabaklar":[6,4,381,249,212,0.494,0.7888,98,"b",0.964],"kehfici":[6,259,381,178,244,0.4972,0.858,72,"b",0.983],"kazma":[6,443,381,220,266,0.4977,0.8385,98,"b",0.986],"kehfener":[6,669,381,155,283,0.6,0.916,80,"b",0.774],"kehtabela":[6,830,381,194,281,0.5,0.9126,84,"b",0.639],"yaprakyigin":[6,1030,381,271,173,0.4779,0.7888,115,"s",0.838],"baltakutuk":[6,1307,381,230,259,0.4978,0.8265,105,"b",0.987],"kehodun":[6,1543,381,258,208,0.5019,0.7888,112,"b",0.965],"kehmantar":[6,1807,381,233,222,0.5021,0.8002,85,"s",0.961],"turuncucali":[6,4,670,296,257,0.5152,0.7974,115,"s",0.889],"altinot":[6,306,670,255,275,0.5294,0.8445,105,"s",0.847],"kizilegrelti":[6,567,670,262,247,0.4905,0.818,105,"s",0.866],"kehkaya":[6,835,670,273,222,0.511,0.7888,105,"k",0.89],"sogut2":[6,1114,670,368,383,0.4864,0.9351,330,"a",0.5],"bataklikservi":[6,1488,670,326,384,0.5123,0.9427,320,"a",0.5],"kizilagac":[6,4,1060,339,383,0.5398,0.9403,290,"a",0.5],"cadikulube":[6,349,1060,388,373,0.518,0.8057,360,"b",0.943],"kazan":[6,743,1060,274,363,0.4964,0.8516,150,"b",0.993],"kayik":[6,1023,1060,349,280,0.341,0.8317,220,"b",0.682],"kurutma":[6,1378,1060,341,340,0.5,0.8037,200,"b",0.988],"mantarkutuk":[6,4,1449,384,287,0.4089,0.7888,230,"b",0.807],"sazkaya":[6,394,1449,346,343,0.4899,0.8112,200,"k",0.945],"otkupu":[6,746,1449,182,274,0.4725,0.8829,78,"b",0.89],"iksirmasa":[6,934,1449,246,253,0.5346,0.8427,118,"b",0.817],"baliksepet":[6,1186,1449,196,242,0.5051,0.8445,76,"b",0.969],"baliktuzak":[6,1388,1449,258,209,0.595,0.8039,105,"b",0.802],"yesilfener":[6,1652,1449,155,294,0.5516,0.9091,85,"b",0.871],"yosunfici":[6,1813,1449,189,253,0.5,0.8537,74,"b",0.989],"halatdirek":[7,4,4,148,266,0.4966,0.8921,68,"b",0.98],"kavanozsandik":[7,158,4,237,257,0.4979,0.8197,92,"b",0.987],"yesilmantar":[7,401,4,233,219,0.4764,0.8083,88,"b",0.91],"nilufer":[7,640,4,276,165,0.596,0.7888,105,"s",0.699],"saz":[7,922,4,256,286,0.502,0.8567,105,"s",0.809],"yosunkutuk":[7,1184,4,248,232,0.494,0.7926,105,"b",0.98],"karasaz":[7,1438,4,280,251,0.5589,0.8099,108,"s",0.861],"genisyaprak":[7,1724,4,268,219,0.5112,0.7888,92,"s",0.963],"siscali":[7,4,296,268,254,0.4981,0.795,105,"s",0.981],"sistas":[7,278,296,262,197,0.5,0.7888,105,"k",0.985],"karcam1":[7,546,296,269,391,0.5186,0.9536,250,"a",0.5],"buzagac":[7,821,296,334,384,0.4596,0.9413,290,"a",0.5],"karcam2":[7,1161,296,305,344,0.5508,0.9402,240,"a",0.5],"karkule":[7,1472,296,281,393,0.4982,0.8599,320,"b",0.989],"buzkristal":[7,4,695,309,361,0.4935,0.8327,210,"b",0.987],"kurkcadir":[7,319,695,377,361,0.5,0.7943,270,"b",0.995],"kizak":[7,702,695,369,255,0.5447,0.7888,230,"b",0.9],"runtasi":[7,1077,695,317,371,0.4984,0.8324,160,"b",0.991],"karkaya":[7,1400,695,340,304,0.4956,0.7888,210,"k",0.985],"buz1":[7,1746,695,229,250,0.5,0.8202,105,"b",0.991],"buz2":[7,4,1072,186,242,0.5,0.8495,90,"b",0.989],"kartas":[7,196,1072,250,225,0.478,0.7897,110,"k",0.956],"karyigin":[7,452,1072,231,216,0.4935,0.7947,105,"k",0.97],"karates":[7,689,1072,244,211,0.4959,0.7888,118,"b",0.992,[0.496,0.308,"#ffa548"]],"karodun":[7,939,1072,223,197,0.4955,0.7888,108,"b",0.982],"karsandik":[7,1168,1072,213,215,0.5,0.8094,88,"b",0.972],"karfici":[7,1387,1072,157,229,0.5191,0.8729,72,"b",0.936],"karfener":[7,1550,1072,157,303,0.5924,0.919,80,"b",0.79],"kartabela":[7,1713,1072,182,287,0.4725,0.9172,82,"b",0.659],"karraket":[7,4,1381,258,259,0.4981,0.8051,110,"b",0.988],"postlar":[7,268,1381,263,244,0.4981,0.789,130,"b",0.989],"karcali":[7,537,1381,251,249,0.494,0.8107,108,"s",0.948],"karot":[7,794,1381,245,251,0.5061,0.8186,98,"s",0.939],"karkuru":[7,1045,1381,260,255,0.5269,0.84,108,"s",0.792],"kartumsek":[7,1311,1381,266,195,0.4718,0.7888,108,"s",0.929],"mese2":[7,1583,1381,388,390,0.5129,0.9412,340,"a",0.438],"ihlamur":[8,4,4,302,409,0.5033,0.9729,270,"a",0.272],"yabanelma":[8,312,4,363,363,0.511,0.952,300,"a",0.355],"balikciev":[8,681,4,391,386,0.5,0.8005,340,"b",0.995],"iskeletekne":[8,1078,4,375,252,0.4707,0.7888,330,"b",0.925],"agkurutma":[8,1459,4,345,334,0.5,0.7967,210,"b",0.994],"cobanaraba":[8,4,419,336,336,0.4851,0.8091,250,"b",0.964],"duyuru":[8,346,419,327,367,0.4817,0.8484,180,"b",0.859],"derekaya":[8,679,419,365,300,0.5164,0.7888,200,"k",0.929],"balikkova":[8,1050,419,187,245,0.484,0.8553,72,"b",0.957],"oltatabure":[8,1243,419,225,284,0.4689,0.8543,92,"b",0.929],"ekmeksepet":[8,1474,419,211,233,0.4976,0.8232,74,"b",0.986],"filesandik":[8,1691,419,235,220,0.4936,0.793,90,"b",0.979],"miltasi":[8,4,792,159,301,0.4969,0.8974,62,"b",0.981],"koybank":[8,169,792,245,211,0.5061,0.7898,122,"b",0.914],"koycit":[8,420,792,268,228,0.4944,0.7888,125,"b",0.981],"koyfener":[8,694,792,157,300,0.6146,0.9228,74,"b",0.745,[0.172,0.48,"#ffa548"]],"papatya":[8,857,792,235,260,0.466,0.8439,84,"s",0.872],"mavicice":[8,1098,792,222,274,0.5225,0.854,84,"s",0.91],"gelincik2":[8,1326,792,209,261,0.4928,0.8468,84,"s",0.967],"derekamis":[8,1541,792,231,289,0.5065,0.8739,92,"s",0.797],"yuvarlakcali":[8,4,1099,277,263,0.5036,0.814,108,"s",0.892],"yesilot":[8,287,1099,251,260,0.4761,0.8469,95,"s",0.801],"acikegrelti":[8,544,1099,266,237,0.4868,0.802,98,"s",0.891],"deretas":[8,816,1099,244,187,0.5328,0.7888,98,"k",0.902],"eskiyel":[8,1066,1099,287,403,0.5418,0.8885,120,"b",0.791],"ciftlikev":[8,1359,1099,383,334,0.4987,0.7888,380,"b",0.992],"ahir":[8,4,1508,362,287,0.4945,0.7888,370,"b",0.989],"kavak":[8,372,1508,174,424,0.5029,0.9723,185,"a",0.5],"hus2":[8,552,1508,360,421,0.5208,0.9625,310,"a",0.325],"zeytin":[8,918,1508,392,394,0.4898,0.9356,300,"a",0.48],"bugdayaraba":[8,1316,1508,367,322,0.4918,0.7888,270,"b",0.984],"bugdaytarla":[9,4,4,379,321,0.4947,0.7888,300,"b",0.984],"korkuluk_":[9,389,4,287,348,0.507,0.9551,130,"b",0.275],"uncuvali":[9,682,4,268,255,0.4944,0.7942,105,"b",0.989],"bugdaycuvali":[9,956,4,225,232,0.4978,0.8105,80,"b",0.987],"basak":[9,1187,4,216,275,0.5093,0.8488,80,"b",0.972],"degirmentasi":[9,1409,4,247,229,0.496,0.7899,98,"b",0.984],"elarabasi":[9,1662,4,272,205,0.4044,0.7894,112,"b",0.801],"saban":[9,4,358,288,179,0.4722,0.7898,118,"b",0.66],"tirmik":[9,298,358,259,282,0.3494,0.8743,88,"b",0.691],"yemlik":[9,563,358,260,187,0.5115,0.7888,112,"b",0.954],"samanbalya":[9,829,358,273,235,0.4927,0.7888,105,"b",0.978],"ciftcit":[9,1108,358,261,195,0.5038,0.7888,125,"b",0.985],"kovan_":[9,1375,358,227,285,0.4956,0.8451,88,"b",0.982],"sutgugum":[9,1608,358,236,247,0.4958,0.814,84,"b",0.983],"aycicegi":[9,4,649,236,281,0.5042,0.8633,90,"s",0.822],"saricali":[9,246,649,252,251,0.4861,0.8083,108,"s",0.964],"bugdayot":[9,504,649,259,264,0.5077,0.8343,95,"s",0.853],"ciftkaya":[9,769,649,241,193,0.4855,0.7888,105,"k",0.954],"ev1":[9,1016,649,359,389,0.4986,0.8178,360,"b",0.997],"ev2":[9,1381,649,346,380,0.5072,0.8244,360,"b",0.974],"firin_":[9,4,1044,370,382,0.4986,0.8098,380,"b",0.992],"kulesi":[9,380,1044,238,420,0.4979,0.8892,265,"b",0.987],"taverna":[9,624,1044,375,401,0.5013,0.8173,380,"b",0.987],"tezgah2":[9,1005,1044,339,347,0.4912,0.8111,255,"b",0.976],"cardak":[9,1350,1044,331,382,0.4985,0.83,250,"b",0.991],"kiraz":[9,4,1470,391,377,0.4847,0.93,300,"a",0.5],"servi":[9,401,1470,185,412,0.4838,0.9697,120,"a",0.5],"saksicali":[9,592,1470,242,245,0.4855,0.8376,95,"b",0.831],"ciceklik":[9,840,1470,288,190,0.4878,0.7888,165,"b",0.976],"lavanta":[9,1134,1470,180,252,0.4833,0.9104,62,"b",0.633],"citcali":[9,1320,1470,272,191,0.3658,0.7979,135,"b",0.717],"sokaklamba":[9,1598,1470,71,312,0.5,0.9562,62,"b",0.972],"bayrak":[9,1675,1470,159,329,0.5031,0.9663,85,"b",0.352],"pano":[10,4,4,262,289,0.5095,0.8623,115,"b",0.767],"tahtabank":[10,272,4,266,220,0.4981,0.7888,120,"b",0.966],"ficilar":[10,544,4,222,243,0.5068,0.8248,110,"b",0.968],"sandiklar":[10,772,4,250,260,0.514,0.818,115,"b",0.956],"cuvallar":[10,1028,4,234,229,0.4979,0.8003,95,"b",0.987],"samanaraba_":[10,1268,4,300,216,0.3717,0.7974,140,"b",0.737],"silahtezgah":[10,1574,4,234,297,0.4979,0.846,105,"b",0.987],"yalak":[10,4,307,277,277,0.4964,0.8049,115,"b",0.986],"elmasepet":[10,287,307,173,201,0.4798,0.8601,75,"b",0.821],"bahceduvar":[10,466,307,276,216,0.6486,0.8258,150,"b",0.688]}/*SONUC*/
  const {coords,drift}=atlas, details=new WeakMap(), extras=[], lights=[], litter=[], spot=[], counts={}, roots=[], used=new Map()
  // Oyun yeni görünümle açılır. V ile klasiğe dönülebilir.
  let ready=false, enabled=false, opening=null
  const active=()=>ready&&enabled
  const night=()=>clamp((cos((G.clock-4500)*T/5400)+.48)*.73,0,1)
  function noise(a,b,s=0){
    let n=Math.imul(a|0,0x4b36be75)^Math.imul(b|0,0x23b7e06d)^Math.imul(s|0,0x83d2e45b)
    n=Math.imul(n^(n>>>16),0x7feb352d)
    n=Math.imul(n^(n>>>15),0x846ca68b)
    return ((n^(n>>>16))>>>0)/4294967296
  }
  const families={}
  for(const k of Object.keys(coords)){
    const f=k.replace(/\d+$/,'')
    ;(families[f]??=[]).push(k)
  }
  // Prioritize distant reuse over a blind random roll, including at zone seams.
  function choose(o,ids){
    let best=-1,id
    for(let j=0;j<ids.length;j++){
      const k=ids[j],list=used.get(k)||[]
      let nearest=1550*1550
      for(let i=list.length-1;i>=0;i--){
        const dy=o.y-list[i].y
        if(dy>1550) break
        nearest=min(nearest,(o.x-list[i].x)**2+dy*dy)
      }
      const value=nearest*(.88+.24*noise(o.x,o.y,27+j))+.0001
      if(value>best){best=value;id=k}
    }
    if(!used.has(id))used.set(id,[])
    used.get(id).push(o)
    return id
  }
  // Resimde otomatik bulunamayan ışıklar: [x, y (0-1), renk]
  const GLOWS={mezarkulube:[.7,.62,'#ffa548'],mezararaba:[.07,.48,'#ffa548'],mavifener:[.22,.35,'#7cb8ff'],mumlar:[.45,.3,'#ffb45a'],mavimantar:[.4,.3,'#7cd0ff'],kehribarkaya:[.45,.5,'#ff9a2e'],kehribararaba:[.5,.1,'#ff9a2e'],madenciev:[.58,.57,'#ffa548'],yontmatezgah:[.75,.35,'#ffa548'],kehribar1:[.5,.45,'#ff9a2e'],kehfener:[.2,.52,'#ffa548'],cadikulube:[.67,.46,'#b6f04a'],kazan:[.5,.42,'#a4f04a'],kayik:[.93,.22,'#ffa548'],yesilfener:[.24,.46,'#b6f04a'],yesilmantar:[.5,.35,'#c8f04a'],mantarkutuk:[.6,.4,'#c8f04a'],karkule:[.62,.4,'#ffa548'],kizak:[.92,.62,'#ffa548'],karfener:[.21,.45,'#ffa548'],balikciev:[.74,.63,'#ffa548'],iskeletekne:[.34,.22,'#ffa548'],cobanaraba:[.21,.31,'#ffa548'],duyuru:[.84,.39,'#ffa548'],yeldegirmeni:[.5,.6,'#ffa548'],ciftlikev:[.5,.63,'#ffa548'],runtasi:[.56,.5,'#6fc8ff'],buzkristal:[.5,.5,'#8fd4ff'],kulube:[.47,.72,'#ffa548'],avcicadir:[.36,.37,'#ffa548'],kule:[.85,.24,'#ffa548'],ates:[.52,.6,'#ff9a3c'],kurttasi:[.5,.4,'#ffb45a'],demirci_:[.6,.55,'#ff9a3c'],ev1:[.62,.62,'#ffad59'],ev2:[.6,.5,'#ffad59'],firin_:[.24,.62,'#ff9a3c'],kulesi:[.44,.5,'#6fb0ff'],taverna:[.5,.52,'#ffad59'],tezgah2:[.1,.45,'#ffad59'],sokaklamba:[.45,.24,'#ffb45a'],kafesfener:[.72,.5,'#ff5a36'],kiraz:[.3,.6,'#ffb45a'],cardak:[.5,.35,'#ffad59'],
    obsidyen:[.45,.7,'#ff7a30'],runtas:[.5,.4,'#ff8a30'],korkutuk:[.5,.6,'#ff7a30'],yanikagac:[.45,.6,'#ff7a30'],yanik2:[.5,.6,'#ff7a30'],yanik3:[.5,.75,'#ff7a30'],lahit_:[.4,.3,'#62f08a'],bokbocegi:[.5,.5,'#62f08a'],karakule:[.66,.32,'#ff6a3c'],vitray:[.55,.45,'#7cc8ff'],demirates:[.47,.2,'#ff7038'],maden:[.5,.2,'#ffa548']}
  function assign(o,id,width,lift=0,tree=false,limit=2){
    const u=U[id]
    let data
    if(u){
      const k=width/u[3]
      data={a:['uc'+u[0],u[1],u[2],u[3],u[4]],id,w:width,h:u[4]*k,bx:-u[5]*width,by:-u[6]*u[4]*k,flip:1,lift,tree,phase:noise(o.x,o.y,2)*6.28,fade:1}
    }else{
      const a=coords[id]
      if(!a)throw Error('Koru sprite '+id)
      const s=min(width/a[7],o.w*limit/a[8])
      data={a,b:drift[id],id,w:s,h:s,bx:-a[5]*s,by:-a[6]*s,flip:tree&&noise(o.x,o.y,9)>.5?-1:1,lift,tree,phase:noise(o.x,o.y,2)*6.28,fade:1}
    }
    details.set(o,data)
    counts[id]=(counts[id]||0)+1
    if(tree)roots.push([o.x,o.y,id])
    const spotOf=u&&(u[10]||GLOWS[id]),lamp=spotOf&&[(spotOf[0]-u[5]),(u[6]-spotOf[1])*data.h/data.w,spotOf[2]]
    if(lamp)lights.push({o,data,lamp})
  }
  function open(){
    return opening??=(async()=>{
      for(const k of Object.keys(DATA).filter(k=>/^(koru_|uc\d)/.test(k)))images[k]??=await openImage(k,DATA[k])
      ready=true
    })().catch(e=>{opening=null;throw e})
  }
  // Her şeyin yeri terrain/yerlesim.cjs ve crypt.cjs'te belirlenir; burada yalnız resme bağlanır ve ayak izi hesaplanır.
  const blocks=[], own=new Set(), deco=[]
  let planned=false
  const isWet=(x,y)=>!!sea[indexAt(clamp(x,0,W-16),clamp(y,0,H-16))]
  function plan(){
    if(planned)return
    planned=true
    // Dağa işlenmiş kırmızı kapının ışığı
    for(const [x,y] of [[738,5664],[738,5800],[1210,7930],[1300,7960],[1500,8130],[772,7060],[871,7024]])lights.push({o:{x,y,w:300},data:{flip:1,w:300,lift:0,fade:.7,id:'koz'},lamp:[0,0,'#ff8a2a']})
    for(const h of [0,150,290])lights.push({o:{x:14723,y:6330,w:300},data:{flip:1,w:300,lift:0,fade:1,id:'kapi'},lamp:[0,h/300,'#ff3320']})
    for(let i=scenery.length-1;i>=0;i--){
      const o=scenery[i],id=o.id
      if(!id){
        if(o.t===12||o.t===15)lights.push({o,house:true})
        if([17,29,33,36,44,50,51].includes(o.t))spot.push(o)
        continue
      }
      const u=U[id],tree=o.t===4
      if(o.t===7){ // yürünen süs: zemine en yakın katman
        scenery.splice(i,1)
        assign(o,id,o.w);litter.push(o)
        continue
      }
      own.add(o)
      assign(o,id,o.w,0,tree,tree?1.5:3)
      const d=details.get(o),v=u?o.w:d.w*coords[id][7]
      if(tree){const k=u?max(11,o.w*u[9]*.24):o.w*.04+7;blocks.push([o.x+(u?(.5-.5)*o.w:0),o.y,k,k*.6]);if(noise(o.x,o.y,3)<.4)spot.push(o)}
      else if(id!=='bugdaytarla'&&!/^mz(cit|yan|direk|kapi)/.test(id)){const k=v*(u?u[9]:.8)*.43;blocks.push([o.x,o.y,k,k*(o.t===5?.5:.46)])}
    }
    // Su kıyısı: sazlar
    for(const [x,y,rx,ry] of POOLS)for(let j=0;j<12;j++){
      const a=j*2.4+noise(x,y,j),p={x:x+.904*rx*cos(a),y:y+.904*ry*sin(a),w:120,t:7,zone:6}
      if(!isWet(p.x,p.y)){p.w*=.8;assign(p,noise(p.x,p.y,5)<.6?'saz':'karasaz',p.w);litter.push(p)}
    }
    litter.sort((a,b)=>a.y-b.y)
  }
  function add(list){
    if(!active())return
    for(const o of extras)if(inView(o,o.w*2.25))list.push(o)
  }
  function shadow(c,o,contact){
    if(!active())return false
    const a=details.get(o)
    if(!a)return false
    if(a.id==='mzyan')return true
    const r=a.a,y=-a.lift*camera.pitch
    castShape(c,maskOf('koru.'+a.id,images[r[0]],r.slice(1,5)),a.bx,a.by+y,a.w,a.h,y,a.flip,contact)
    return true
  }
  // Her resim kendi küçük dokusuna ayrılır: ekran kartı dev sayfaları değil yalnız görünenleri taşır.
  const cuts=new Map()
  function blit(c,r,x,y,w,h){
    const px=max(w,h)*camera.k*view.p,big=max(r[3],r[4])
    const n=px<90?112:px<190?224:big
    const key=r[0]+'|'+r[1]+'|'+r[2]+'|'+n
    let tile=cuts.get(key)
    if(tile){cuts.delete(key);cuts.set(key,tile)}
    else{
      const k=min(1,n/big),buf=document.createElement('canvas')
      buf.width=max(1,round(r[3]*k));buf.height=max(1,round(r[4]*k))
      const c2=buf.getContext('2d')
      c2.imageSmoothingQuality='high'
      c2.drawImage(images[r[0]],r[1],r[2],r[3],r[4],0,0,buf.width,buf.height)
      tile=toTexture(buf)
      if(cuts.size>=320){const f=cuts.keys().next().value;cuts.get(f).close?.();cuts.delete(f)}
      cuts.set(key,tile)
    }
    c.drawImage(tile,x,y,w,h)
  }
  function sprite(a,k=0,c=ctx){
    const {a:r,b,bx,by,w,h}=a,alpha=c.globalAlpha
    if(b&&k>.022){
      if(k<.986){
        c.globalAlpha=alpha*(1-k*k)
        blit(c,r,bx,by,w,h)
      }
      c.globalAlpha=alpha*k
      blit(c,b,bx,by,w,h)
      c.globalAlpha=alpha
    }else blit(c,r,bx,by,w,h)
  }
  function draw(o){
    if(!active())return false
    const a=details.get(o)
    if(!a)return false
    const {x,y,w}=o,h=-a.by+camera.pitch*a.lift
    const behind=p=>p&&p.y<y+6-a.lift&&p.y>y-h*.95/camera.pitch&&abs(p.x-x)<(U[a.id]?a.w*.46:a.w*a.a[7]*.51)+20
    const opacity=(behind(G)||behind(target)) ? a.id==='bugdaytarla'?.34:.26 : 1
    a.fade+=(opacity-a.fade)*(1-Math.exp(-frameTime*16))
    ctx.save()
    ctx.translate(x,y-a.lift*camera.pitch)
    if(a.id==='skiff'&&0){ctx.translate(0,1.8*sin(1.41*now+a.phase));ctx.rotate(.012*sin(1.144*now+a.phase))}
    ctx.scale(a.flip,1)
    ctx.globalAlpha=.78*a.fade
    if(!U[a.id])shade(0,0,w*(a.tree?.356:.59),w*(a.tree?.109:.19));else shade(0,0,w*(a.tree?.26:.5),w*(a.tree?.08:.15))
    ctx.globalAlpha=a.fade
    let wind=0
    if(a.b&&G.opts.quality>0&&w*camera.k>37){
      const wave=sin(now*1.62-x*.004+y*.0019+a.phase*.33)+.32*cos(now*2.72+a.phase)
      wind=clamp(.44+.47*wave,0,1)
    }
    sprite(a,wind)
    if(a.id==='yeldegirmeni'&&images.yel_kanat){
      // Yelkenler kulenin milinde ağır ağır döner.
      const s=a.w*1.49
      ctx.translate(a.bx+a.w*.49,a.by+a.h*.287);ctx.rotate(now*.42)
      ctx.drawImage(images.yel_kanat,-s/2,-s/2,s,s)
    }
    ctx.restore()
    return true
  }
  function mill(o){
    if(!active())return
    const j=G.opts.quality===0?0:floor(now*18)%20
    ctx.save()
    ctx.globalAlpha=o.fade??1
    ctx.translate(o.x,o.y);ctx.scale(o.w/610,o.w/610)
    const n=447
    ctx.drawImage(images.koru_cark,j%5*352,floor(j/5)*352,352,352,-163-.527*n,-169-.539*n,n,n)
    ctx.restore()
  }
  function riverSurface(){
    const y0=camera.y,y1=y0+view.h/camera.ky
    if(camera.x<6760&&camera.x+view.w/camera.k>5520){
      for(let j=floor(y0/26)-1;j<=min(350,floor(y1/26));j++){
        const f=(now*.24+noise(j,50))%1,y=j*26+f*64
        if(crossings.some(k=>abs(y-k[1])<k[3]*.56))continue
        const x=river(y)+(noise(j,80)*2-1)*(bank(y)-37),w=8+21*noise(j,90)
        ctx.globalAlpha=.29*sin(f*PI)
        line(x-w,y,x+w,y+sin(j+now)*3,'#d4eff5',2.1)
        if(j%3===0)line(x-3,y+6,x+.86*w,y+6,'#9dc5c2',1.5)
      }
    }
    for(const [x,y,w,h,pier] of POOLS){
      if(abs(x-G.x)>view.w/camera.k*.56+w||abs(y-G.y)>view.h/camera.ky*.62+h)continue
      for(let i=0;i<5;i++){
        const v=(i*1.857+now*.268+x)%1,a=i*4.41+y,r=.59
        const q=x+cos(a)*w*r,l=y+sin(a)*h*r
        if(pier&&highway[indexAt(q,l)])continue
        ctx.globalAlpha=.354*sin(PI*v)
        ctx.beginPath();ctx.ellipse(q,l,6+v*51,1.75+v*15,0,.2,4.9);ctx.strokeStyle='#a4cdb0';ctx.lineWidth=1.37;ctx.stroke()
      }
    }
  }
  function tracks(){
    // Two broken wheel ruts on the existing east and west trade roads.
    for(const [a,b] of [[4755,5388],[6072,6246],[9860,11195]]){
      if(camera.x>b+100||camera.x+view.w/camera.k<a-100||camera.y>5300||camera.y+view.h/camera.ky<5120)continue
      for(const sign of [-1,1]){
        ctx.setLineDash([28,7,136,19,87,4,211,25])
        ctx.beginPath()
        for(let x=a;x<=b;x+=19){
          const y=5201+sign*37+8*sin(x*.008)+4*sin(x*.017)+noise(x,sign)*3
          if(x===a)ctx.moveTo(x,y);else ctx.lineTo(x,y)
        }
        ctx.lineWidth=10;ctx.strokeStyle='#24130c27';ctx.stroke()
        ctx.lineWidth=3;ctx.strokeStyle='#2e14092d';ctx.stroke()
        ctx.setLineDash([])
      }
    }
  }
  // A single cached mask of broken sunlight. Project it on the floor, never above characters.
  let gaps
  function Canopy(){
    const day=1-night(), z=G.zone
    if(day<.05||z===9||z===10||z===11)return
    if(!gaps){
      const c=document.createElement('canvas');c.width=340;c.height=176
      const b=c.getContext('2d')
      for(let i=0;i<75;i++){
        const t=i*2.39996,q=sin(i*17.312)*.489+.495
        b.globalAlpha=.27+.52*noise(i,17)
        b.drawImage(halo('#ffe1a0'),142+124*cos(t)*q,77+sin(t)*64*q,18+51*noise(i,63),13+20*noise(i,15))
      }
      gaps=toTexture(c)
    }
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    for(const o of spot){
      if(!details.get(o)?.tree||!inView(o,460))continue
      const {x,y,w}=o,dx=sin(now*.593+x)
      ctx.globalAlpha=day*(weather?.041:.137)*(.82+.16*dx)
      ctx.drawImage(gaps,x-.915*w+dx*8,y-.29*w,w*1.241,w*.68)
    }
    ctx.restore()
  }
  function bed(c,moving=false){
    if(!active())return
    const q=G.opts.quality
    if(moving&&q<2)return
    const lo=camera.y-128,hi=camera.y+view.h/camera.ky+164,xa=camera.x-140,xb=camera.x+view.w/camera.k+140
    c.save()
    let start=0,end=litter.length
    while(start<end){
      const i=(start+end)>>>1
      if(litter[i].y<lo)start=i+1
      else end=i
    }
    if(!q)start+=start&1
    for(let i=start;i<litter.length;i+=q?1:2){
      const p=litter[i]
      if(p.y>hi)break
      if(p.x<xa||p.x>xb)continue
      const d=details.get(p)
      if(Boolean(d.b&&q===2&&p.w*camera.k>31)!==moving)continue
      c.save()
      c.translate(p.x,p.y)
      c.scale(d.flip,1/camera.pitch)
      c.globalAlpha=.46
      c.drawImage(halo('#080508'),-p.w*.54,-p.w*.206,p.w*1.08,p.w*.412)
      c.globalAlpha=.87
      sprite(d,moving?.44+.43*sin(now*2.4+d.phase):0,c)
      c.restore()
    }
    c.restore()
  }
  function land(){
    if(!active())return
    ctx.save()
    tracks()
    if(G.opts.quality>0){
      Canopy()
      bed(ctx,true)
      riverSurface()
    }
    ctx.restore()
  }
  function lightAt(l){
    const {o,data:d,lamp}=l
    if(l.house){
      const k=o.t===12?(o.f?-.326:.326):.201
      return [o.x+o.w*k,o.y-o.w*(o.t===12?.44:.36)/camera.pitch,'#ffad59']
    }
    return [o.x+lamp[0]*d.flip*d.w,o.y-d.lift-lamp[1]*d.w/camera.pitch,lamp[2]]
  }
  function pierce(fn,k){
    if(!active())return
    for(const [x,y,w,h] of JACKAL)if(inView({x,y},300))fn(x,y,w*4+h,k*.75)
    for(const l of lights)if(inView(l.o,450)){
      const [x,y]=lightAt(l)
      fn(x,y,l.house?177:238,k*(l.house?.35:.73))
    }
  }
  function haze(x,y,w,h,c,alpha){
    ctx.globalAlpha=alpha;ctx.drawImage(halo(c),x-w,y-h,w*2,h*2)
  }
  function smoke(x,y,H,c,A,t,rate){
    for(let j=0;j<7;j++){
      const f=(j/7+t*rate+x*.067)%1,r=H*(.093+.32*f)
      haze(x+H*(.395*f*f+.081*sin(t*1.4+j)*f),y-H*f,r,r*.94,c,A*(1-f)*(.6+.39*sin(PI*f)))
    }
  }
  function air(){
    if(!active())return
    const quality=pace.ease>1?0:G.opts.quality,t=now,k=night(),z=G.zone
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    for(const l of lights){
      const {o}=l
      if(!inView(o,428)||l.house&&k<.05)continue
      const [x,y,c]=lightAt(l),f=.94+.046*sin(t*7+x)+.037*cos(t*11-y)
      const a=(l.data?.fade??o.fade??1)*f
      if(l.house){
        haze(x,y,77,62,c,a*.192*k)
        haze(x,o.y-o.w*.169,137,40,'#ff9b43',a*.143*k)
      }else{
        haze(x,y,133,118,c,a*(.178+.22*k))
        haze(x,y,32,32,c,a*.37)
        if(l.data.id==='royalurn'){
          haze(x,y-8,19,28,c,a*.72)
          for(let j=0;j<4;j++){const u=(t*.87+j*.241+x)%1;haze(x+sin(t*4+j)*u*15,y-11-u*58,4.5,6,c,a*(1-u))}
        }
        haze(o.x,o.y-l.data.lift,119,53,c,a*(.059+.149*k))
      }
    }
    // Köz Demirhanesi: ocak, krater ve lav gölü titreşir; avludaki korlar nefes alır.
    if(inView({x:900,y:6900},2900)){
      const f=.86+.09*sin(t*6.3)+.05*sin(t*13.7),[X,Y,K]=FORGE
      haze(738,5634,150,120,'#ff7a1e',.42*f);haze(738,5619,64,58,'#ffd27a',.6*f);haze(780,5824,240,95,'#ff7a1e',.17*f)
      haze(1210,7925,200,80,'#ff6a16',.42*f)
      for(let j=0;j<4;j++)haze(1430+j*72,8000+j*88,66,78,'#ff6a16',.17+.05*sin(t*2+j))
      for(const [x,y,w] of [[845,340,70],[1190,500,90],[1130,640,90],[1240,700,80],[640,590,50],[455,690,70]])haze(X+x*K,Y+y*K,w,w*.6,'#ff6a16',.13+.09*sin(t*1.3+x))
      // Maden fenerleri
      haze(772,7060,42,42,'#ffb050',.38*f);haze(871,7024,36,36,'#ffb050',.34*f)
      // Ejder halkası nefes alır
      haze(RUNE[0],RUNE[1],RUNE[2]*1.05,RUNE[3]*1.05,'#ff5a15',.09+.07*sin(t*1.1))
      for(let j=0;j<14;j++){const u=(t*(.34+j%3*.07)+j*.381)%1,q=j%3;haze(q?738+sin(j*7+t*2)*46*(.4+u):1210+sin(j*5)*130*u,q?5604-u*210:7910-u*260,4+2*(1-u),4+2*(1-u),'#ffb347',.9*(1-u))}
    }
    // Çakal: gözler ağır ağır yanıp söner, kapı aralığından yeşil ışık sızar.
    for(const [x,y,w,h] of JACKAL)if(inView({x,y},300)){
      const slit=h>60,f=slit?.8+.2*sin(t*2.3):.62+.38*sin(t*1.15),a=f*(.55+.45*k)
      haze(x,y,w*2.6,h*(slit?1.05:2.6),'#4dff62',a*.55)
      haze(x,y,w*(slit?.55:1.1),h*(slit?.9:1.1),'#c6ffb8',a*.8)
      if(slit)haze(x-60,y+h*1.25,150,70,'#4dff62',a*.3)
    }
    ctx.globalCompositeOperation='source-over'
    // Krater ve ocak bacası tüter.
    if(inView({x:900,y:6700},2900)){smoke(1210,7930,560,'#8b817d',.6,t,.07);smoke(1190,7920,430,'#6b5c5a',.6,t+9,.06);smoke(FORGE[0]+693,FORGE[1]-278,300,'#c9c0b8',.55,t,.12)}
    if(quality){
      if(k>.2&&[0,1,2,3,4,5,6,7].includes(z)){
        ctx.globalCompositeOperation='lighter'
        for(const o of spot)if(details.get(o)?.tree&&inView(o,198)){
          const v=sin(t*.91+o.x)*.5+.5,tx=o.x+o.w*.49*sin(.48*t+o.x),ty=o.y-65+cos(.76*t+o.y)*26
          haze(tx,ty,17,13,'#bcd975',v*k*.37);haze(tx,ty,4,4,'#fff99d',v*k*.91)
        }
        ctx.globalCompositeOperation='source-over'
      }
      for(const o of spot){
        if(!inView(o,507))continue
        const {x,y,w,t:kind,zone}=o,d=details.get(o)
        const lift=v=>y-v/camera.pitch
        if(kind===50||kind===51){
          smoke(x,lift(.379*w),w*.74,'#443436',.204,t,.19)
          ctx.globalCompositeOperation='lighter'
          haze(x,lift(.157*w),w*.74,w*.26,'#ff5a15',.143+.046*sin(t*3+x))
          ctx.globalCompositeOperation='source-over'
        }else if(kind===17||kind===36){
          const hut=kind===36
          smoke(x+w*(hut?.19:.192),lift(w*(hut?.793:.877)),hut?141:233,'#c8c4b6',.143,t,.159)
        }else if(kind===29){
          for(let j=0;j<9;j++)haze(x+w*.021+sin(t*1.4+j*3)*69,lift(115+cos(t*2+j)*21),83,44,'#cbecf1',.085)
        }else if(kind===33||kind===44){
          smoke(x,lift(w*(kind===44?1.6:.521)),kind===44?91:131,'#968779',.117,t,.263)
        }else if(d?.tree){
          const snow=zone===8,burn=zone===9||zone===10
          const f=(t*(burn?.218:.157)+noise(x,y,6))%1
          const u=x+sin(t*1.25+d.phase)*22+(f-.386)*.629*w
          const v=lift(w*((burn?.04+.88*f:.897-.86*f)+.075*noise(x,y,9)))
          ctx.globalAlpha=.866*sin(PI*f)*d.fade
          if(burn||snow){
            ctx.fillStyle=snow?'#e9f4ff':'#f0964a'
            ctx.beginPath();ctx.arc(u,v,snow?2.6:1.7,0,T);ctx.fill()
          }else{
            ctx.fillStyle=zone===5?'#db9343':zone===6?'#8e9251':'#908249'
            ctx.beginPath();ctx.ellipse(u,v,5.45,1.41+abs(cos(6*t+x))*1.59,t*3+x,0,T);ctx.fill()
          }
        }
      }
      if(z===6){
        for(const [x,y,w,h] of POOLS){
          if(abs(x-G.x)>view.w/camera.k*.55+w||abs(y-G.y)>view.h/camera.ky*.6+h)continue
          for(let i=0;i<3;i++){
            const u=t*.181+i*2.7+x
            haze(x+.38*w*sin(u),y+cos(u)*h*.53-27,w*.92,46+17*cos(u),'#99c8bb',.117)
          }
        }
      }
      // Fog bands stay attached to the terrain even during auto-walk.
      const fog=!pace.ease&&[3,6,7,8].includes(z)
      if(fog){
        const c=['#92b4bd','#87a6a2','#cfd5e4'][z===8?2:z===6?1:0]
        for(let i=floor(camera.x/1140)-1;i<=(camera.x+view.w/camera.k)/1140+1;i++){
          for(let j=floor(camera.y/576)-1;j<=(camera.y+view.h/camera.ky)/576+1;j++){
            const s=noise(i,j,101)*6.28
            haze(i*1140+238*sin(t*.092+s),j*576+152*cos(t*.053+s),758,135,c,(z===6?.117:z===3?.061:.061)*(.72+.27*cos(s+t*.22)))
            if(k>.31&&quality===2)haze(i*1140+148*sin(t*.43+s),j*576+67*sin(t*.62+s),19,18,'#b6efd5',k*.53)
          }
        }
      }
    }
    ctx.restore()
  }
  function stats(){
    return {ready,enabled,trees:roots.length,extras:extras.length,litter:litter.length,lights:lights.length,counts:{...counts},unused:Object.keys(coords).filter(id=>!counts[id]),placed:extras.map(o=>[details.get(o).id,o.zone,o.x,o.y-details.get(o).lift])}
  }
  const all=()=>[...scenery,...extras].map(o=>[o,details.get(o)?.id||'t'+o.t])
  return {open,plan,blocks,look:o=>details.get(o),owns:o=>own.has(o),all:()=>all(),draw,bed,land,add,shadow,air,pierce,mill,stats,get enabled(){return enabled},set enabled(v){enabled=!!v;cachedCamera='';needsFrame=true}}
})()
// Çevre görünümü bilgisayara göre hatırlanır, kayda ve sunucuya gitmez.
const sceneryKey = 'Velmora:cevre'
let sceneryWish = false
async function setScenery(fresh, quiet = false) {
  sceneryWish = !!fresh
  try { localStorage.setItem(sceneryKey, fresh ? '1' : '0') } catch {}
  if (fresh) {
    try { await Koru.open() } catch { sceneryWish = false; toast('Yeni görünüm açılamadı.'); return }
    if (!sceneryWish) return // yüklenirken vazgeçildi
  }
  Koru.enabled = sceneryWish
  if (panel === 'options') settingsWindow()
  if (!quiet) toast('Çevre görünümü: ' + (sceneryWish ? 'Yeni' : 'Klasik'))
}
function recallScenery() {
  return setScenery(true, true)
}
