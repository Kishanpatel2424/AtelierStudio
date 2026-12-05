import { chestPocket, singlePiece } from './presets.mjs'

export const shirt = {
  id: 'shirt',
  name: 'Tailored Shirt',
  family: 'Western',
  fit: 'Classic fit',
  shells: singlePiece([
    [-.94,.58,.285], [-.76,.59,.30], [-.24,.53,.298],
    [.13,.57,.328], [.51,.62,.349], [.73,.61,.302],
    [.87,.445,.24], [.98,.22,.167],
  ], { tailoredHem: true }),
  sleeve: { span: .99, width: .223 },
  pocket: chestPocket(),
  closure: { count: 7, bottomFromHem: .16 },
  defaults: {
    color: '#b7ad98', collar: 'Spread collar', sleeve: 'Full length', edge: 'Tonal stitch',
    pocket: 'Patch', motif: 'None', placement: 'Chest', fabric: 'Cotton'
  }
}
