import { styles } from '../src/options.js'

export const pilotPrompt = 'One isolated stylized vinyl toy hairpiece, removable bob hair for a round chibi head. Swept side part, two broad rounded swoops over forehead, solid smooth volumes, backed by a round cap with no noisy strands. Only a detached hairpiece, no head, face, skin, neck, mannequin, stand, base, or props. Compact simple geometry, symmetric overall footprint, front faces +Z, upright Y. A clean untextured closed mesh for a modular collectible character.'

export const cost = 5

const descriptions = {
  hair: [
    'A removable side-part hairpiece with two broad swept locks and a rounded bob cap.',
    'A removable cap of eight chunky rounded curls around one central rounded cluster.',
    'A short removable hairpiece with a raised quiff sweeping from left to right.',
    'A chin-length removable bob hairpiece with thick straight fringe and two rounded side locks.',
    'A swept-back removable hairpiece with a prominent round bun at the high back.'
  ],
  eyes: [
    'One dark raised eye shaped like a tall rounded bean, with a slightly inward tilt.',
    'One expressive round raised vinyl eye, a circular domed button with a broad border lip.',
    'One low, elongated sleepy eye, a narrow almond-shaped dome with a clean tapered inner corner.',
    'One closed smiling eye, a short raised arch with round ends.',
    'One small rounded eye with an expressive raised brow. Join the details discreetly along the flat back.'
  ],
  nose: [
    'A tiny protruding round button nose with a flat back.',
    'A broad softly rounded bulb nose with a flat back.',
    'A slender vertically elongated nose with a bridge, rounded tip, and flat back.',
    'A wide shallow nose with a low bridge, rounded edges, and a flat back.',
    'A little projecting rounded wedge nose with a soft point and flat back.'
  ],
  mouth: [
    'One short raised smiling mouth in a swooping upward arc with rounded ends and a flat back.',
    'One broad, expressive open smile with a recessed oval center and a thick rounded rim.',
    'One tiny surprised open mouth formed by a thick smooth oval ring with a shallow recessed center.',
    'One slightly off-center smiling lip, upturned on one side and thin on the other.',
    'One broad open laugh with a curved crescent rim and softly rounded corners.'
  ],
  ears: [
    'One right-side ear with a classic curved outer rim and shallow recessed inner fold.',
    'One right-side ear shaped like a softly rounded little disk with a shallow centered dimple.',
    'One tall right-side ear with a vertically elongated, slightly tapered outline.',
    'One broad right-side ear that projects outward, with a smooth shallow inner bowl.',
    'One small right-side ear with a round stud fused to the lower lobe.'
  ],
  body: [
    'One soft round closed torso wearing a classic crew-neck T-shirt, with a subtle chest patch and no projecting arms.',
    'One soft round closed torso wearing a hoodie, with a low padded hood at the upper back and two broad drawstrings.',
    'One soft round closed torso wearing a bomber jacket, with a broad zipper seam and a distinct waistband.',
    'One soft round closed torso wearing a striped T-shirt. Show three subtle raised horizontal stripe bands in geometry.',
    'One soft rounded closed torso wearing bib overalls, with a broad chest bib and two raised shoulder straps.'
  ],
  arms: [
    'One right-side straight relaxed upper sleeve and forearm, a rounded vertical capsule with a cuff and no hand.',
    'One right-side toy arm sleeve, smoothly angled outward with a broad shoulder and round cuff, without a hand.',
    'One right-side toy arm sleeve with a gentle forward bend and a rounded cuff, without a hand.',
    'One right-side toy arm sleeve slightly bent at the elbow. Add a simple rounded cuff and omit the hand.',
    'One right-side toy arm sleeve with a gentle backward sweep, fitted shoulder and rounded cuff, without a hand.'
  ],
  shoes: [
    'One right-foot chunky lace-up sneaker with a fat rounded toe, understated broad laces, and a flat sole.',
    'One right-foot ankle boot with a rounded toe, thicker heel, straight cuff and broad flat sole.',
    'One right-foot skate shoe, a low broad sneaker with a flat cupsole and rounded toe.',
    'One right-foot slip-on loafer with smooth uppers, a single broad strap and a flat sole.',
    'One right-foot toy clog with a tall round toe, open heel, and flat sole.'
  ],
  extras: [
    'One pair of thick round eyeglass frames with open lens holes, a short joined bridge, and close-fitting temple ends.',
    'One softly curved, low-profile headband for a round chibi head. Model a continuous crescent arch with blunt rounded ends.',
    'One bow-shaped hair clip, two plump loops joined by a broad center knot and a flush back.',
    'One pair of over-ear headphones, two plump ear cups connected with one smooth curved headband.',
    'One compact satchel, a small rounded rectangular body with a raised flap and broad clasp. Fuse a short diagonal strap across its back.'
  ]
}

export const jobs = Object.entries(descriptions).flatMap(([part, options]) => options.map((description, i) => {
  const index = part === 'extras' ? i + 1 : i
  const slot = `${part}-${index}`
  const pairing = ['eyes', 'ears', 'arms', 'shoes'].includes(part) ? ' Make only one side. The outward side points toward positive X.' : ''
  const prompt = `${description}${pairing} Make only this isolated modular part of a round vinyl chibi collectible. Simple smooth large forms with smooth closed geometry. Upright Y, front faces positive Z. No surrounding person, mannequin, stand, pedestal, background or additional objects.`
  return { slot, part, index, label: styles[part][index], prompt }
}))

export function identifyPrompt(prompt) {
  if (prompt === pilotPrompt) return jobs[0]
  return jobs.find(job => job.prompt === prompt)
}

export function previewRequest(job) {
  return {
    mode: 'preview',
    ai_model: 'meshy-t2',
    model_type: 'smart-topology',
    target_polycount: 1000,
    target_formats: ['glb'],
    prompt: job.prompt
  }
}
