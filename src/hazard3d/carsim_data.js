// Shared data for the full-car explorer: sub-parts (zoom targets in car space: x forward, y up, z right) and system extras.
// pos = [x,y,z] of the part centre, R = camera distance when zoomed on it.
export const SUBS={
 engine:[
  {id:'block',name:'Cylinder block and pistons',desc:'The block holds four cylinders. Each piston slides up and down; burning fuel pushes it down, and the connecting rod turns that into rotation of the crankshaft.',pos:[2.6,1.08,0],R:3.4},
  {id:'crank',name:'Crankshaft and flywheel',desc:'The crankshaft converts the pistons’ up-and-down motion into spinning. The heavy flywheel on the back smooths the pulses between power strokes.',pos:[1.75,0.9,0],R:3.0},
  {id:'head',name:'Cylinder head, valves and camshaft',desc:'Valves open and close the gas passages. The camshaft, turned at half crankshaft speed, pushes each valve open at exactly the right moment.',pos:[2.6,1.65,0],R:3.0},
  {id:'plugs',name:'Spark plugs and coils',desc:'At the end of compression each plug fires a spark across its gap to ignite the fuel and air mixture.',pos:[2.6,1.95,0],R:2.8},
  {id:'intake',name:'Intake manifold and throttle',desc:'Air enters through the throttle, which opens as you press the accelerator, then is shared between the four cylinders.',pos:[2.6,1.5,.75],R:3.0},
  {id:'belt',name:'Drive belt and pulleys',desc:'One belt from the crankshaft pulley turns the alternator and the water pump.',pos:[3.62,1.0,0],R:2.8},
  {id:'oil',name:'Oil pan and oil pump',desc:'The pump pushes oil to every bearing so metal parts slide on a film of oil instead of grinding.',pos:[2.6,.62,0],R:3.2}],
 radiator:[
  {id:'core',name:'Radiator core',desc:'Hot coolant flows through many thin tubes. Air passing over the fins carries the heat away.',pos:[3.9,1.1,0],R:3.4},
  {id:'fan',name:'Cooling fan',desc:'When you are slow or stopped there is little natural airflow, so the fan pulls air through the radiator.',pos:[3.62,1.1,0],R:3.2},
  {id:'hoses',name:'Hoses and thermostat',desc:'Hoses carry coolant between engine and radiator. The thermostat stays closed on a cold engine so it warms up quickly.',pos:[3.4,1.5,.5],R:3.0},
  {id:'pump',name:'Water pump',desc:'Driven by the belt, it circulates coolant around the engine and through the radiator.',pos:[3.55,.9,.2],R:2.6}],
 battery:[
  {id:'batt',name:'12 V battery',desc:'Stores electrical energy to start the engine and to run lights and electronics when the engine is off.',pos:[3.2,1.2,-1.05],R:2.6},
  {id:'alt',name:'Alternator',desc:'Driven by the belt, it generates electricity while the engine runs, recharging the battery and powering the car.',pos:[3.45,.95,-.62],R:2.6},
  {id:'starter',name:'Starter motor',desc:'A powerful electric motor that spins the flywheel to start the engine, then disengages.',pos:[1.9,.85,.5],R:2.6},
  {id:'cables',name:'Cables and fuses',desc:'Thick cables carry heavy starter current. Fuses protect each circuit from overload.',pos:[3.0,1.3,-.9],R:3.0}],
 clutch:[
  {id:'disc',name:'Clutch disc',desc:'A friction disc between engine and gearbox. When pressed against the flywheel it carries power; when released it lets the gearbox be disconnected.',pos:[1.45,1.08,0],R:2.4},
  {id:'plate',name:'Pressure plate and diaphragm spring',desc:'The spring clamps the disc to the flywheel. Pressing the pedal pulls the plate away.',pos:[1.4,1.08,0],R:2.4},
  {id:'release',name:'Release bearing and fork',desc:'The pedal moves the fork, which pushes the release bearing onto the spring to open the clutch.',pos:[1.15,1.08,.2],R:2.4},
  {id:'pedal',name:'Clutch pedal and hydraulics',desc:'Pedal force is carried by fluid in a small master and slave cylinder to the fork.',pos:[1.65,.95,.78],R:2.4}],
 gearbox:[
  {id:'gears',name:'Gear sets',desc:'Pairs of different-sized gears change the ratio. Low gears multiply torque for pulling away, high gears keep revs low at speed.',pos:[.5,1.08,0],R:2.6},
  {id:'sync',name:'Synchronisers',desc:'Cones that match the speed of the gear and shaft before the dog teeth lock, so gears change smoothly.',pos:[.5,1.08,0],R:2.2},
  {id:'shift',name:'Shift lever and forks',desc:'Your lever moves a fork that slides the synchroniser sleeve onto the chosen gear.',pos:[.4,1.7,0],R:2.6},
  {id:'oilg',name:'Gear oil',desc:'Splashes over the gears to lubricate and cool them.',pos:[.5,.75,0],R:2.6}],
 driveshaft:[
  {id:'shaft',name:'Propeller shaft',desc:'A hollow steel tube that carries torque from the gearbox to the rear axle.',pos:[-1.5,.75,0],R:3.0},
  {id:'ujoint',name:'Universal joints',desc:'Flexible joints let the shaft keep turning even as the rear axle moves up and down.',pos:[-.7,.75,0],R:2.4},
  {id:'centre',name:'Centre bearing',desc:'A rubber-mounted bearing that supports the middle of long shafts and damps vibration.',pos:[-1.6,.75,0],R:2.4}],
 differential:[
  {id:'crown',name:'Crown wheel and pinion',desc:'Turn the drive through 90 degrees and give the final gear reduction.',pos:[-2.7,.65,0],R:2.4},
  {id:'spider',name:'Spider and side gears',desc:'Let the left and right wheels turn at different speeds in a corner while sharing the same torque.',pos:[-2.7,.65,0],R:2.0},
  {id:'axle',name:'Axle shafts',desc:'Carry power from the differential out to each rear wheel.',pos:[-2.7,.65,.9],R:3.0},
  {id:'dhouse',name:'Axle housing',desc:'Holds the gears in oil and carries the weight of the car.',pos:[-2.7,.65,0],R:3.0}],
 brakes:[
  {id:'disc',name:'Brake disc',desc:'A spinning steel disc fixed to the wheel. Pads squeeze it and friction slows the wheel.',pos:[2.7,.65,1.28],R:2.2},
  {id:'caliper',name:'Caliper and pads',desc:'Hydraulic pistons push friction pads onto both sides of the disc.',pos:[2.95,.95,1.3],R:2.2},
  {id:'master',name:'Master cylinder and booster',desc:'Your foot pushes a piston that pressurises the brake fluid. The booster multiplies your effort using engine vacuum.',pos:[2.0,1.45,.7],R:2.6},
  {id:'lines',name:'Brake lines and fluid',desc:'Steel pipes and flexible hoses carry the fluid pressure to every wheel. Fluid cannot compress, so pressure arrives instantly.',pos:[2.3,.7,.9],R:3.2},
  {id:'pedal',name:'Brake pedal and lever',desc:'The pedal is a lever that multiplies your leg force before it reaches the booster.',pos:[1.65,.95,.6],R:2.4}],
 abs:[
  {id:'module',name:'ABS hydraulic unit',desc:'Valves and a pump that can release and re-apply pressure to each wheel many times per second.',pos:[2.1,1.25,-.75],R:2.2},
  {id:'sensor',name:'Wheel speed sensors',desc:'A sensor at each wheel reads a toothed ring to tell the computer how fast every wheel turns.',pos:[2.7,.65,-1.3],R:2.2},
  {id:'ecu',name:'Control unit (ESC)',desc:'Compares wheel speeds. If one slows too fast it is about to lock, so the unit pulses its brake pressure.',pos:[2.1,1.25,-.75],R:2.0}],
 suspension:[
  {id:'spring',name:'Coil spring',desc:'Supports the car’s weight and absorbs bumps by compressing and expanding.',pos:[2.7,1.15,1.2],R:2.6},
  {id:'damper',name:'Shock absorber (damper)',desc:'Forces oil through small valves to remove the energy stored in the spring so the car does not keep bouncing.',pos:[2.7,1.1,1.2],R:2.6},
  {id:'arms',name:'Control arms (wishbones)',desc:'Hinged arms that let each wheel move up and down while holding it in the right position.',pos:[2.7,.75,1.0],R:3.0},
  {id:'arb',name:'Anti-roll bar',desc:'A twisting steel bar that links left and right wheels to reduce body roll in corners.',pos:[2.2,.6,0],R:3.8},
  {id:'subframe',name:'Subframe',desc:'A strong frame that carries the suspension and engine mounts and isolates vibration from the body.',pos:[2.7,.55,0],R:4.0}],
 steering:[
  {id:'wheel',name:'Steering wheel',desc:'Your input. It turns the column and also carries the horn, airbag and controls.',pos:[1.2,1.95,.78],R:2.2},
  {id:'column',name:'Steering column',desc:'A shaft with universal joints that is designed to collapse in a crash.',pos:[1.6,1.65,.78],R:2.4},
  {id:'rack',name:'Rack and pinion',desc:'A small gear on the column moves a toothed bar sideways, turning the front wheels.',pos:[2.95,.8,.2],R:3.4},
  {id:'assist',name:'Power assistance motor',desc:'An electric motor adds force so the wheel is light at low speed.',pos:[2.95,.95,.9],R:2.4},
  {id:'tie',name:'Tie rods and knuckles',desc:'Rods link the rack to each wheel’s steering arm so both wheels turn together.',pos:[2.8,.75,1.1],R:2.8}],
 airbags:[
  {id:'driver',name:'Driver airbag',desc:'Stored folded in the steering wheel hub. A gas generator inflates it in about 30 milliseconds.',pos:[1.2,1.95,.78],R:2.2},
  {id:'pass',name:'Passenger airbag',desc:'Located in the dashboard to protect the front passenger.',pos:[1.45,1.95,-.75],R:2.4},
  {id:'belt',name:'Seat belt and pretensioner',desc:'In a crash a small charge pulls the belt tight in milliseconds so you are held in place before the airbag arrives.',pos:[-.25,2.05,.95],R:2.8},
  {id:'sensor',name:'Crash sensors',desc:'Accelerometers in the bumper and cabin detect a sudden stop and decide whether to fire the airbags.',pos:[4.3,.9,0],R:3.2}],
 exhaust:[
  {id:'manifold',name:'Exhaust manifold',desc:'Collects hot gas from all four cylinders into one pipe.',pos:[2.6,1.0,-.75],R:2.6},
  {id:'cat',name:'Catalytic converter',desc:'A honeycomb coated with precious metals that converts harmful gases into less harmful carbon dioxide, water and nitrogen.',pos:[.6,.42,-1.0],R:2.6},
  {id:'muffler',name:'Muffler (silencer)',desc:'Baffles inside cancel sound waves so the engine is quiet.',pos:[-3.4,.55,-.95],R:3.0},
  {id:'pipe',name:'Pipes and tailpipe',desc:'Route the gas under the car and out of the back, away from the passengers.',pos:[-1.0,.4,-1.0],R:4.0}],
 fuel:[
  {id:'tank',name:'Fuel tank',desc:'A sealed tank under the rear seat, away from the crumple zones.',pos:[-1.9,.62,0],R:3.4},
  {id:'pump',name:'Fuel pump and gauge sender',desc:'An electric pump inside the tank pushes fuel at high pressure to the engine. A float tells the gauge how much is left.',pos:[-1.9,.85,.3],R:2.6},
  {id:'filler',name:'Filler neck and cap',desc:'Where fuel enters. The cap seals the tank and keeps vapours in.',pos:[-3.2,1.2,1.5],R:2.8},
  {id:'lines',name:'Fuel lines and filter',desc:'Carry fuel forward to the engine and strain out dirt on the way.',pos:[-.3,.45,.9],R:4.0},
  {id:'rail',name:'Fuel rail and injectors',desc:'Spray a precise mist of fuel into the air stream for each cylinder.',pos:[2.6,1.35,.55],R:2.6}],
 tyres:[
  {id:'tread',name:'Tread and sidewall',desc:'Grooves push water out from under the tyre. Only a hand-sized patch of each tyre touches the road.',pos:[2.7,.65,1.55],R:2.6},
  {id:'rim',name:'Wheel rim',desc:'Holds the tyre and bolts to the hub.',pos:[2.7,.65,1.8],R:2.4},
  {id:'valve',name:'Valve and pressure',desc:'Correct pressure keeps the tyre’s shape, grip and fuel economy. Check it monthly.',pos:[2.7,.3,1.8],R:2.2}]
};
export const SYSGROUP={engine:'powertrain',radiator:'powertrain',exhaust:'powertrain',fuel:'powertrain',clutch:'transmission',gearbox:'transmission',driveshaft:'transmission',differential:'transmission',brakes:'chassis',suspension:'chassis',steering:'chassis',tyres:'chassis',battery:'electrical',abs:'safety',airbags:'safety'};
// camera focus per system: centre [x,y,z], distance R, azimuth az, elevation el
export const FOCUS={
 engine:{p:[2.6,1.2,0],R:6.2,az:2.6,el:.45},radiator:{p:[3.8,1.1,0],R:5,az:2.0,el:.25},battery:{p:[3.2,1.1,-.9],R:5.5,az:2.5,el:.5},
 clutch:{p:[1.45,1.05,0],R:4.5,az:2.7,el:.3},gearbox:{p:[.4,1.05,0],R:5.5,az:2.7,el:.3},driveshaft:{p:[-1.5,.75,0],R:6,az:2.9,el:.25},differential:{p:[-2.7,.7,0],R:5,az:2.6,el:.35},
 brakes:{p:[2.7,.75,.6],R:5.5,az:.5,el:.2},abs:{p:[2.6,1.0,-.2],R:6,az:2.6,el:.4},suspension:{p:[2.7,1.0,0],R:7.5,az:2.5,el:.3},
 steering:{p:[2.0,1.4,.4],R:6.5,az:.9,el:.35},airbags:{p:[.9,1.8,0],R:6.5,az:2.9,el:.3},exhaust:{p:[-.2,.5,-.8],R:10,az:3.1,el:.5},
 fuel:{p:[-2.2,.8,0],R:7.5,az:2.7,el:.4},tyres:{p:[2.7,.7,0],R:6,az:2.5,el:.15}
};
