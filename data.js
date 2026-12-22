// Cookie Bakery: the menu.
// 20 flavours, 50 toppings, 30 drizzles. Everything is drawn in code from these colours.

const FLAVOURS = [
  { id: 'classic',    name: 'Classic choco chip',     dough: '#e9c995', baked: '#c98d4a', speck: '#3b2314', specks: 'chips' },
  { id: 'double',     name: 'Double chocolate',       dough: '#6b4027', baked: '#4a2a18', speck: '#f3e9dc', specks: 'chips' },
  { id: 'macadamia',  name: 'White choco macadamia',  dough: '#ecd3a4', baked: '#d3a15f', speck: '#fbf6ea', specks: 'chunks' },
  { id: 'oatmeal',    name: 'Oatmeal raisin',         dough: '#dcbc8a', baked: '#b98a52', speck: '#5a2e3a', specks: 'dots' },
  { id: 'peanut',     name: 'Peanut butter',          dough: '#e2b977', baked: '#c08440', speck: '#8a5a2b', specks: 'fork' },
  { id: 'snicker',    name: 'Snickerdoodle',          dough: '#efd8b0', baked: '#d6a96c', speck: '#8b5a2b', specks: 'dust' },
  { id: 'sugar',      name: 'Sugar cookie',           dough: '#f6e7c8', baked: '#e8c58c', speck: '#ffffff', specks: 'sugar' },
  { id: 'redvelvet',  name: 'Red velvet',             dough: '#b9333a', baked: '#8e2228', speck: '#fff8f0', specks: 'chips' },
  { id: 'cream',      name: 'Cookies and cream',      dough: '#d9cdbd', baked: '#b9a78f', speck: '#2a2220', specks: 'chunks' },
  { id: 'saltcaramel',name: 'Salted caramel',         dough: '#e7c08a', baked: '#c4843f', speck: '#fffaf0', specks: 'sugar' },
  { id: 'ginger',     name: 'Gingerbread',            dough: '#b87a45', baked: '#8e5528', speck: '#5a3418', specks: 'dust' },
  { id: 'lemon',      name: 'Lemon',                  dough: '#f6e59a', baked: '#e2c45c', speck: '#fff7c2', specks: 'zest' },
  { id: 'coconut',    name: 'Coconut',                dough: '#f3e8d2', baked: '#dcc199', speck: '#ffffff', specks: 'shreds' },
  { id: 'strawberry', name: 'Strawberry',             dough: '#f4b6c2', baked: '#e08a9d', speck: '#c2334f', specks: 'dots' },
  { id: 'mocha',      name: 'Mocha',                  dough: '#b08260', baked: '#86593a', speck: '#3a2418', specks: 'chips' },
  { id: 'matcha',     name: 'Matcha',                 dough: '#b5cf86', baked: '#8faf5c', speck: '#f7f3e3', specks: 'chips' },
  { id: 'ube',        name: 'Ube',                    dough: '#a985c9', baked: '#7f5aa6', speck: '#f5ecff', specks: 'chips' },
  { id: 'mango',      name: 'Mango',                  dough: '#ffd27a', baked: '#f0a93a', speck: '#ff9f1c', specks: 'dots' },
  { id: 'pandan',     name: 'Pandan',                 dough: '#9fd39a', baked: '#6fae6a', speck: '#eaf7e0', specks: 'shreds' },
  { id: 'calamansi',  name: 'Calamansi',              dough: '#e6ec8f', baked: '#c7cf55', speck: '#6b8e23', specks: 'zest' }
];

// shape = how one piece is drawn, count = pieces per drop, size = piece size relative to the cookie
const TOPPINGS = [
  // Fruit
  { id: 'strawberry', name: 'Strawberry slices', group: 'Fruit', shape: 'slice', colors: ['#e23b4a', '#f6e27a', '#ffb3b8'], count: 4, size: 0.11 },
  { id: 'mango', name: 'Mango cubes', group: 'Fruit', shape: 'cube', colors: ['#ffb52e', '#e8920c', '#ffd57a'], count: 5, size: 0.08 },
  { id: 'blueberries', name: 'Blueberries', group: 'Fruit', shape: 'berry', colors: ['#4b5aa8', '#2f3a75', '#9aa7e0'], count: 6, size: 0.07 },
  { id: 'raspberries', name: 'Raspberries', group: 'Fruit', shape: 'raspberry', colors: ['#d6265a', '#a3163f', '#ff7aa2'], count: 4, size: 0.09 },
  { id: 'cherries', name: 'Cherries', group: 'Fruit', shape: 'cherry', colors: ['#c0122f', '#3f8a2c', '#ff6b7f'], count: 3, size: 0.09 },
  { id: 'banana', name: 'Banana slices', group: 'Fruit', shape: 'slice', colors: ['#fff1b8', '#8a6a2a', '#fff9dc'], count: 4, size: 0.1 },
  { id: 'kiwi', name: 'Kiwi', group: 'Fruit', shape: 'slice', colors: ['#6aa33a', '#1f1a12', '#cfe8a0'], count: 3, size: 0.11 },
  { id: 'cranberries', name: 'Dried cranberries', group: 'Fruit', shape: 'raisin', colors: ['#b0243a', '#7a1526'], count: 7, size: 0.06 },
  { id: 'raisins', name: 'Raisins', group: 'Fruit', shape: 'raisin', colors: ['#4a2230', '#2a1018'], count: 7, size: 0.06 },
  { id: 'orangepeel', name: 'Candied orange peel', group: 'Fruit', shape: 'peel', colors: ['#ff8a1f', '#d8650a'], count: 4, size: 0.09 },
  // Chocolate and candy
  { id: 'dark-chips', name: 'Dark choco chips', group: 'Chocolate', shape: 'chip', colors: ['#3a2014', '#21110a', '#6b4a38'], count: 8, size: 0.06 },
  { id: 'white-chips', name: 'White choco chips', group: 'Chocolate', shape: 'chip', colors: ['#f8f1e2', '#d9cbb0', '#ffffff'], count: 8, size: 0.06 },
  { id: 'milk-chunks', name: 'Milk choco chunks', group: 'Chocolate', shape: 'chunk', colors: ['#7a4a2c', '#55301b', '#a06f4c'], count: 5, size: 0.08 },
  { id: 'curls', name: 'Chocolate curls', group: 'Chocolate', shape: 'curl', colors: ['#5a3420', '#8a5a3c'], count: 4, size: 0.1 },
  { id: 'marshmallows', name: 'Mini marshmallows', group: 'Chocolate', shape: 'marsh', colors: ['#fffaf5', '#e8dcd0'], count: 6, size: 0.07 },
  { id: 'rainbow', name: 'Rainbow sprinkles', group: 'Chocolate', shape: 'sprinkle', colors: ['#ff5d8f', '#ffd23f', '#3bceac', '#5e60ce', '#ff8c42'], count: 16, size: 0.05 },
  { id: 'choc-sprinkles', name: 'Chocolate sprinkles', group: 'Chocolate', shape: 'sprinkle', colors: ['#4a2a18', '#3a1f12'], count: 16, size: 0.05 },
  { id: 'pearls', name: 'Candy pearls', group: 'Chocolate', shape: 'pearl', colors: ['#ffb3d1', '#b3e5ff', '#fff0a8', '#c9b3ff'], count: 10, size: 0.05 },
  { id: 'gummies', name: 'Gummy bears', group: 'Chocolate', shape: 'gummy', colors: ['#ff4f6d', '#ffd23f', '#5bd17a', '#ff9a3c'], count: 3, size: 0.1 },
  { id: 'hearts', name: 'Candy hearts', group: 'Chocolate', shape: 'heart', colors: ['#ff8fb1', '#ffd1dc', '#c9f0d6', '#fff1a8'], count: 4, size: 0.08 },
  // Nuts and crunch
  { id: 'almonds', name: 'Almonds', group: 'Nuts', shape: 'nut', colors: ['#c88a52', '#8f5a2c'], count: 4, size: 0.09 },
  { id: 'walnuts', name: 'Walnuts', group: 'Nuts', shape: 'walnut', colors: ['#a8743f', '#6e4520'], count: 3, size: 0.1 },
  { id: 'pecans', name: 'Pecans', group: 'Nuts', shape: 'nut', colors: ['#8a4f26', '#5a2e12'], count: 3, size: 0.1 },
  { id: 'macadamias', name: 'Macadamia', group: 'Nuts', shape: 'round', colors: ['#f1e2c0', '#d4bf92'], count: 4, size: 0.08 },
  { id: 'pistachios', name: 'Pistachios', group: 'Nuts', shape: 'nut', colors: ['#9cc46b', '#6a8f3c'], count: 5, size: 0.07 },
  { id: 'peanuts', name: 'Peanuts', group: 'Nuts', shape: 'nut', colors: ['#d9a868', '#a87a3e'], count: 6, size: 0.06 },
  { id: 'cashews', name: 'Cashews', group: 'Nuts', shape: 'cashew', colors: ['#ecd2a0', '#c9a56a'], count: 4, size: 0.08 },
  { id: 'cornflakes', name: 'Cornflakes', group: 'Nuts', shape: 'flake', colors: ['#e9b04a', '#c4862a'], count: 6, size: 0.08 },
  { id: 'crumbs', name: 'Cookie crumbs', group: 'Nuts', shape: 'chunk', colors: ['#b07a45', '#7a5028'], count: 7, size: 0.06 },
  { id: 'pretzels', name: 'Pretzel bits', group: 'Nuts', shape: 'chunk', colors: ['#9a5a28', '#f5f0e6'], count: 5, size: 0.07 },
  // Filipino
  { id: 'lecheflan', name: 'Leche flan cubes', group: 'Filipino', shape: 'cube', colors: ['#ffd36b', '#a8551c', '#ffe6a3'], count: 3, size: 0.1 },
  { id: 'cheese', name: 'Cheese strips', group: 'Filipino', shape: 'peel', colors: ['#ffd84a', '#f0b81c'], count: 7, size: 0.08 },
  { id: 'coconut-toasted', name: 'Toasted coconut', group: 'Filipino', shape: 'flake', colors: ['#e6c08a', '#b8864a'], count: 8, size: 0.06 },
  { id: 'polvoron', name: 'Polvoron crumble', group: 'Filipino', shape: 'chunk', colors: ['#f3e2c2', '#d8c09a'], count: 7, size: 0.06 },
  { id: 'pinipig', name: 'Pinipig', group: 'Filipino', shape: 'puff', colors: ['#e9d39a', '#c4a560'], count: 10, size: 0.05 },
  { id: 'kaong', name: 'Kaong', group: 'Filipino', shape: 'gel', colors: ['#ff5d6c', '#ffffff'], count: 5, size: 0.07 },
  { id: 'nata', name: 'Nata de coco', group: 'Filipino', shape: 'gel', colors: ['#eaf6ff', '#ffffff'], count: 5, size: 0.08 },
  { id: 'langka', name: 'Langka', group: 'Filipino', shape: 'peel', colors: ['#ffc93c', '#e0a10a'], count: 4, size: 0.09 },
  { id: 'ubehalaya', name: 'Ube halaya', group: 'Filipino', shape: 'dollop', colors: ['#7b4fa8', '#a77fd0'], count: 1, size: 0.16 },
  { id: 'macapuno', name: 'Macapuno', group: 'Filipino', shape: 'peel', colors: ['#fbf7ee', '#e6dcc8'], count: 6, size: 0.07 },
  // Fancy
  { id: 'gold', name: 'Gold flakes', group: 'Fancy', shape: 'flake', colors: ['#f6c945', '#c9971a'], count: 6, size: 0.05 },
  { id: 'dragees', name: 'Silver dragées', group: 'Fancy', shape: 'pearl', colors: ['#d9dde3'], count: 10, size: 0.045 },
  { id: 'flowers', name: 'Edible flowers', group: 'Fancy', shape: 'flower', colors: ['#ff8fc4', '#ffd23f'], count: 3, size: 0.1 },
  { id: 'macaron', name: 'Mini macaron', group: 'Fancy', shape: 'macaron', colors: ['#ffb3c7', '#fff4e6'], count: 1, size: 0.17 },
  { id: 'meringue', name: 'Meringue kisses', group: 'Fancy', shape: 'dollop', colors: ['#fffaf3', '#e9e1d6'], count: 3, size: 0.09 },
  { id: 'seasalt', name: 'Sea salt flakes', group: 'Fancy', shape: 'flake', colors: ['#ffffff', '#e4e4e4'], count: 8, size: 0.035 },
  { id: 'cinnamon', name: 'Cinnamon sugar', group: 'Fancy', shape: 'dust', colors: ['#a5612a', '#f3e6d0'], count: 1, size: 0.3 },
  { id: 'freezedried', name: 'Freeze-dried strawberry', group: 'Fancy', shape: 'chunk', colors: ['#ff6f8c', '#ffc2cf'], count: 5, size: 0.06 },
  { id: 'stars', name: 'Fondant stars', group: 'Fancy', shape: 'star', colors: ['#fff4d6', '#ffd23f', '#ff9ec7', '#9ad6ff'], count: 4, size: 0.08 },
  { id: 'candle', name: 'Birthday candle', group: 'Fancy', shape: 'candle', colors: ['#7ec8ff', '#ffffff', '#ffb020'], count: 1, size: 0.2 }
];

const DRIZZLES = [
  { id: 'milk-choc', name: 'Milk chocolate', color: '#7a4a2c' },
  { id: 'dark-choc', name: 'Dark chocolate', color: '#3a2014' },
  { id: 'white-choc', name: 'White chocolate', color: '#f8f1e2' },
  { id: 'ruby-choc', name: 'Ruby chocolate', color: '#e0607e' },
  { id: 'caramel', name: 'Caramel', color: '#c8741e' },
  { id: 'salted-caramel', name: 'Salted caramel', color: '#b8651a' },
  { id: 'dulce', name: 'Dulce de leche', color: '#a8611f' },
  { id: 'butterscotch', name: 'Butterscotch', color: '#e0a03a' },
  { id: 'condensed', name: 'Condensed milk', color: '#fff6dc' },
  { id: 'honey', name: 'Honey', color: '#f0b429' },
  { id: 'maple', name: 'Maple syrup', color: '#9c4f12' },
  { id: 'peanut-butter', name: 'Peanut butter', color: '#c98d4a' },
  { id: 'hazelnut', name: 'Hazelnut spread', color: '#5c3520' },
  { id: 'strawberry-syrup', name: 'Strawberry', color: '#e8364f' },
  { id: 'raspberry', name: 'Raspberry', color: '#c2185b' },
  { id: 'blueberry', name: 'Blueberry', color: '#4b5aa8' },
  { id: 'mango-syrup', name: 'Mango', color: '#ffb020' },
  { id: 'passion', name: 'Passion fruit', color: '#f6c026' },
  { id: 'lemon-glaze', name: 'Lemon glaze', color: '#fff08a' },
  { id: 'calamansi-glaze', name: 'Calamansi glaze', color: '#d8e35a' },
  { id: 'matcha-glaze', name: 'Matcha glaze', color: '#8fbf5a' },
  { id: 'ube-glaze', name: 'Ube glaze', color: '#9b6fd0' },
  { id: 'pandan-glaze', name: 'Pandan glaze', color: '#6cc46a' },
  { id: 'coffee-glaze', name: 'Coffee glaze', color: '#8a5a3c' },
  { id: 'vanilla-icing', name: 'Vanilla icing', color: '#fffdf6' },
  { id: 'pink-icing', name: 'Pink royal icing', color: '#ffb6cf' },
  { id: 'cream-cheese', name: 'Cream cheese', color: '#fbf3e4' },
  { id: 'coconut-cream', name: 'Coconut cream', color: '#f7f4ec' },
  { id: 'latik', name: 'Latik syrup', color: '#7a3f14' },
  { id: 'cinnamon-glaze', name: 'Cinnamon glaze', color: '#d9a066' }
];

// What you start with. Everything else unlocks with focus time.
const START = {
  flavours: ['classic', 'double', 'matcha', 'ube'],
  toppings: ['rainbow', 'dark-chips', 'marshmallows', 'strawberry', 'almonds', 'crumbs', 'white-chips', 'blueberries', 'coconut-toasted', 'cheese'],
  drizzles: ['milk-choc', 'white-choc', 'caramel', 'strawberry-syrup', 'condensed']
};

const UNLOCK_EVERY_MIN = 30;
