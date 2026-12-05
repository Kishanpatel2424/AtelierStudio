import { kurti } from './kurti.mjs'
import { sherwani } from './sherwani.mjs'
import { lehenga } from './lehenga.mjs'
import { shirt } from './shirt.mjs'
import { blazer } from './blazer.mjs'
import { dress } from './dress.mjs'

export const templates = [kurti, sherwani, lehenga, shirt, blazer, dress]
export const templateById = id => templates.find(template => template.id === id) ?? templates[0]
