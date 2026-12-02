window.BW_GAME_DATA=window.BW_GAME_DATA||{};
window.BW_GAME_DATA.bosses=Object.freeze([
 {id:"blood_monarch",name:"血冠王ヴァルグ",title:"CRIMSON SOVEREIGN",color:"#a52f58",light:"#ff9ab4",dark:"#321225",hp:1850,speed:48,damage:25,xp:160,radius:29,scale:2.42,art:"crown",actions:[{id:"fan",cooldown:5.2,initial:2.2},{id:"dash",cooldown:8.4,initial:5.2},{id:"summon",cooldown:13.5,initial:8.5}]},
 {id:"thorn_matriarch",name:"棘庭の女王エルダ",title:"THORN GARDEN MATRIARCH",color:"#547d55",light:"#c5ee9e",dark:"#1c3027",hp:2050,speed:42,damage:23,xp:180,radius:30,scale:2.55,art:"thorn",actions:[{id:"thorn_ring",cooldown:6.5,initial:2.6},{id:"root_mark",cooldown:9.5,initial:5.0},{id:"regrowth",cooldown:14,initial:8.0}]},
 {id:"thunder_judge",name:"雷獄の裁定者ゼグ",title:"THUNDER JUDGE",color:"#477eaa",light:"#a4edff",dark:"#172941",hp:1950,speed:57,damage:27,xp:190,radius:28,scale:2.38,art:"thunder",actions:[{id:"lightning_mark",cooldown:7,initial:2.0},{id:"chain_bolts",cooldown:5.8,initial:4.0},{id:"overcharge_dash",cooldown:9.4,initial:6.3}]},
 {id:"ruin_colossus",name:"廃都の巨躯グラヴ",title:"RUIN COLOSSUS",color:"#8b7158",light:"#e3c79a",dark:"#30251e",hp:2750,speed:31,damage:34,xp:230,radius:36,scale:2.9,art:"colossus",actions:[{id:"stomp",cooldown:7.2,initial:2.4},{id:"colossus_charge",cooldown:10.5,initial:5.0},{id:"rubble_burst",cooldown:8.5,initial:7.0}]},
 {id:"void_devourer",name:"虚空喰らいネブラ",title:"NEBULA DEVOURER",color:"#67529b",light:"#d5b9ff",dark:"#211b3c",hp:2400,speed:52,damage:31,xp:260,radius:32,scale:2.68,art:"void",actions:[{id:"gravity_pull",cooldown:8.0,initial:2.8},{id:"phase_shift",cooldown:10.5,initial:5.8},{id:"void_volley",cooldown:6.2,initial:4.2}]}
]);
window.BW_GAME_DATA.bossRewards=Object.freeze([
 {id:"crown_force",name:"血冠の覇気",icon:"♛",desc:"攻撃力を永続的に18%強化。重ねて取得可能。",kind:"damage"},
 {id:"chrono_drive",name:"時脈加速器",icon:"⌛",desc:"通常攻撃の間隔を永続的に12%短縮。重ねて取得可能。",kind:"rate"},
 {id:"immortal_core",name:"不滅の心核",icon:"✚",desc:"最大HPを45増加し、HPを同量回復。",kind:"hp"},
 {id:"blood_archive",name:"血晶の大記録庫",icon:"✧",desc:"通常攻撃の追加弾を1発獲得。重ねて取得可能。",kind:"multishot"},
 {id:"gravity_engine",name:"重力収束機関",icon:"◎",desc:"経験値結晶の吸引範囲を永続的に110拡大。",kind:"magnet"}
]);
