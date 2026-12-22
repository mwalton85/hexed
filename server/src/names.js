/* Every table goes by a word and two numbers, easy to say down the phone. */
const WORDS = ('Adder Alder Amber Apple Ash Badger Barley Bat Beech Bell Berry Birch Bramble Briar Broom Candle Cauldron Cedar Cinder Clover Copper'
  + ' Cricket Crow Daisy Dusk Elder Elm Ember Fern Finch Fox Foxglove Frost Garnet Hare Hawthorn Hazel Heather Heron Holly Honey Ivy Jet Juniper Kestrel'
  + ' Lantern Lark Laurel Lavender Linden Magpie Maple Marsh Meadow Mint Mist Moon Moss Moth Nettle Nutmeg Oak Opal Orchid Otter Owl Pebble Pepper Pine'
  + ' Plum Poppy Primrose Quartz Quill Raven River Robin Rose Rowan Saffron Sage Salt Silver Sorrel Sparrow Star Stoat Storm Swift Tansy Thistle Thorn'
  + ' Thunder Thyme Toad Velvet Violet Willow Winter Wolf Wren Yarrow Yew').split(' ');
const SKIP = [14, 18, 28, 69, 88];                                       // numbers that carry other meanings

const pick = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
export function newName() {
  let n; do n = 10 + pick(90); while (SKIP.indexOf(n) >= 0);
  return WORDS[pick(WORDS.length)] + ' ' + n;
}
/* "rowan42", "Rowan 42" and "rowan-42" are all the same table */
export function slugOf(s) {
  const m = /^\s*([a-z]{2,12})[^a-z0-9]{0,3}(\d\d)\s*$/i.exec(String(s || ''));
  return m ? m[1].toLowerCase() + '-' + m[2] : null;
}
