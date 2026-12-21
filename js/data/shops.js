// The 14 GTA 6 mod shops. `classes` = vehicle classes the shop specializes in.
// `region` orders the route in the task list (1 = Leonida Keys/Mariana, 2 = Vice City,
// 3 = Port Gellhorn/Kelly County, 4 = far north). Sources are listed in README.md.
export const SHOPS = [
  { id: 'coastal', name: 'Coastal Auto Care', area: 'Southwest of Key Lento, Mariana County', region: 1, classes: ['retro'], spec: 'Retro cars',
    note: 'First shop. Unlocks during the mission Just a Scratch.' },
  { id: 'capri', name: 'Capri Classic', area: 'Capri, south of Tortoise Lake, Mariana County', region: 1, classes: ['muscle'], spec: 'Muscle cars' },
  { id: 'euroform', name: 'Euroform Automotive', area: 'Little Cuba, Vice City', region: 2, classes: ['luxury', 'sports', 'coupe', 'sedan'], spec: 'Luxury cars' },
  { id: 'vac', name: 'Vice Auto Customs', area: 'Southeastern Balsero, Vice City', region: 2, classes: ['tuner'], spec: 'Tuners' },
  { id: 'lowballers', name: 'Lowballers Customs', area: 'Where Balsero meets Salton, Vice City', region: 2, classes: ['lowrider'], spec: 'Lowriders' },
  { id: 'vinyl', name: 'Vice Vinyl', area: 'Southern Stockyard, Vice City', region: 2, classes: [], spec: 'Wraps and liveries for any vehicle' },
  { id: 'stockyard', name: 'Stockyard Speedshop', area: 'Northern Stockyard, Vice City', region: 2, classes: ['hotrod'], spec: 'Hot rods' },
  { id: 'twf', name: 'Two Wheel Fury Motorsport', area: 'West of Southside, Vice City', region: 2, classes: ['sportbike'], spec: 'Sport bikes' },
  { id: 'rideout', name: 'Rideout Customs', area: 'Crosstown, Vice City', region: 2, classes: ['donk'], spec: 'Donks', ue: true },
  { id: 'whisler', name: 'Whisler Motorsport', area: 'Port Gellhorn, Kelly County', region: 3, classes: ['race', 'super'], spec: 'Race cars' },
  { id: 'dirt', name: 'Dirt Merchants', area: 'South of Port Gellhorn, Kelly County', region: 3, classes: ['dirtbike'], spec: 'Dirt bikes' },
  { id: 'wasteland', name: 'Wasteland Off-Road', area: 'North of Port Gellhorn, Kelly County', region: 3, classes: ['offroad', 'truck', 'suv'], spec: 'Off-road cars' },
  { id: 'ledford', name: 'Ledford Motorcycle Workshop', area: 'Near Grayson, Lummox County', region: 4, classes: ['chopper'], spec: 'Choppers and classic bikes' },
  { id: 'willie', name: "One-Eyed Willie's Auto Shop", area: 'Near Lake Leonida, Ambrosia', region: 4, classes: ['offroad', 'truck', 'suv'], spec: 'Off-road, hand-painted art', ue: true },
];

export const CLASSES = [
  ['super', 'Supercar'], ['race', 'Race car'], ['sports', 'Sports'], ['luxury', 'Luxury'], ['coupe', 'Coupe'],
  ['sedan', 'Sedan'], ['tuner', 'Tuner'], ['muscle', 'Muscle'], ['retro', 'Retro / classic'], ['hotrod', 'Hot rod'],
  ['lowrider', 'Lowrider'], ['donk', 'Donk'], ['suv', 'SUV'], ['offroad', 'Off-road'], ['truck', 'Pickup truck'],
  ['van', 'Van'], ['other', 'Other'], ['sportbike', 'Sport bike'], ['dirtbike', 'Dirt bike'], ['chopper', 'Chopper / classic bike'],
];

export const BIKE_CLASSES = ['sportbike', 'dirtbike', 'chopper'];
