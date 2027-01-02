import Data from './Data.json' assert { type: 'json' }
import { getPageAccessToken, uploadReel, checkVideoStatus } from './fb.js'
import { uploadToInstagram, publishToInstagram } from './insta.js'
import { uploadYTVideo } from './yt.js'
import ProgressManager from './ProgressManager.cjs'
import run from './actions.cjs'
import { deleteVideosByNumber } from './cleanUp.js'

const numbers = {
  0: '0',
  1: '१',
  2: '२',
  3: '३',
  4: '४',
  5: '५',
  6: '६',
  7: '७',
  8: '८',
  9: '९',
}

const tk = [
  'बालकाण्ड',
  'अयोध्यकाण्ड',
  'अरण्यकाण्ड',
  'किष्किन्धकाण्ड',
  'सुन्दरकाण्ड',
  'युद्धकाण्ड',
]

const getHindiNumber = (num) => {
  const numStr = num.toString()
  let hindiNumStr = ''
  for (let char of numStr) {
    hindiNumStr += numbers[char] || char
  }
  return hindiNumStr
}

const getData = (ch, verse) => {
  const DataItem = Data[`kand${ch}`][verse - 1]
  const title = `Valamiki Ramayan kand ${ch} - sarga ${verse}`
  const caption = `Valamiki Ramayan kand ${ch} - sarga ${verse}

वाल्मीकिरामायण ${tk[ch - 1]} - सर्ग ${getHindiNumber(verse)}

${DataItem['title_hindi'].replace(/\n/g, ' ')}

#hoonerwala #explorepage #explore #ram #spiritual #bhakti #devotional #art #motivational #kand${ch} ${DataItem['hashtags'].join(' ')}

Disclaimer: This content and the images are AI-generated. The facts and information provided are for general informational purposes only and may not represent the most current or accurate details. Please verify with credible sources before making decisions. Always consult multiple references for confirmation.`

  return { title, caption }
}

const pageIdFB = process.env.FB_PAGEID
const accessTokenFB = process.env.FB_TOKEN

async function runner() {
  await run()
  const pm = new ProgressManager()
  const { currentInsta, currentYt, currentFB } = pm.getCurrent()
  const minValue = Math.min(currentInsta, currentYt, currentFB)

  const { ch: instaCh, verse: instaVerse } = pm.getChapterAndVerse(currentInsta)
  const { ch: YtCh, verse: YtVerse } = pm.getChapterAndVerse(currentYt)
  const { ch: FBCh, verse: FBVerse } = pm.getChapterAndVerse(currentFB)

  const instaData = getData(instaCh, instaVerse)
  const ytData = getData(YtCh, YtVerse)
  const fbData = getData(FBCh, FBVerse)

  let instaCreationID, fbRes, instaRes, ytRes, videoIdFB, pageAccessTokenFB

  if (minValue === currentYt) {
    // YT UPLOAD
    ytRes = await uploadYTVideo(
      `./content/final${YtCh}-${YtVerse}.mp4`,
      ytData.title,
      ytData.caption,
      `./thumbnails/${YtCh}/${YtVerse}/cover.png`,
    )
    if (ytRes) {
      pm._load()
      pm.updateCurrentYt(currentYt + 1)
    } else {
      process.exit(1)
    }
  }

  if (minValue === currentInsta) {
    // INSTA UPLOAD
    try {
      instaCreationID = await uploadToInstagram(
        instaData.caption,
        instaCh,
        instaVerse,
      )
    } catch (err) {
      console.log('❌ Error uploading to Instagram:', err)
    }
  }

  if (minValue === currentFB) {
    //   FB UPLOAD
    try {
      pageAccessTokenFB = await getPageAccessToken(accessTokenFB, pageIdFB)

      videoIdFB = await uploadReel(
        pageAccessTokenFB,
        pageIdFB,
        `./content/final${FBCh}-${FBVerse}.mp4`,
        fbData.caption,
      )
    } catch (err) {
      console.log('❌ Error uploading to FB:', err)
    }
  }

  if (minValue === currentInsta && instaCreationID) {
    instaRes = await publishToInstagram(instaCreationID, pm, currentInsta)
    // if (!instaRes) {
    //   console.log('Instagram upload failed, existing...')
    //   process.exit(1)
    // }
  }

  if (minValue === currentFB && pageAccessTokenFB && videoIdFB) {
    fbRes = await checkVideoStatus(videoIdFB, pageAccessTokenFB, pm, currentFB)

    // if (!fbRes) {
    //   console.log('Facebook upload failed, existing...')
    //   process.exit(1)
    // }
  }

  deleteVideosByNumber('./content', minValue - 5, pm)
}

runner()
