'use strict'
// Independent from Atlas recipes. A blank head, dot eyes and a hidden face have
// different continuity constraints, even if the surface material is identical.
const Minimal = (() => {
  const compact = (v) => v.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{Cf}]/gu, '')
  function search(data, query, form = '', face = '') {
    const words = query.trim().replace(/(?:没有五官|无五官|无脸)的?/g, '无五官 ')
      .replace(/剪纸无五官/, '剪纸 无五官').trim().split(/\s+/).map(compact)
    return data.samples.filter((s) => {
      if ((form && s.form !== form) || (face && s.face !== face)) return false
      const group = data.forms[s.form], appearance = data.faces[s.face]
      const tokens = [s.id, s.name, s.en, group.name, group.en, appearance.name, appearance.en,
        ...appearance.aliases, ...s.aliases, s.medium.zh, s.medium.en, s.use, '极简与符号']
      return words.every((word) => tokens.some((v) => compact(v).includes(word)))
    })
  }
  // Conservative, local check for direct conflicts in either language. Never
  // silently rewrite a user's request or transmit a rejected field in JSON.
  function conflict(s, value) {
    const v = compact(value)
    if (!v) return ''
    if (/笑|眨|眼|眉|鼻|嘴|唇|口型|张口|开口|闭口|露齿|吐舌|说话|讲话|大喊|歌唱|唱歌|打哈欠|脸|面部|五官|表情|泪|哭|凝视|目光|视线|特写|睫|瞳|張口|臉|說話|淚|wink|blink|smil|laugh|grin|frown|mouth|eye|brow|nose|teeth|tongue|speak|talk|yawn|singing|facial|crying|tears|gaze|closeup|portrait/.test(v) ||
        /\b(lips?|face|sing|cry|kiss|cheeks?)\b/i.test(value))
      return '请改用身体动作传情，例如「' + s.action.zh + '」。'
    if (s.face === 'back' && /回头|转头|扭头|转身|转向|正面|侧面|回望|转圈|转一圈|环绕|面向|侧身|回眸|turn|rotate|spin|front|profile|orbit|lookback/.test(v))
      return '这个案例只露背影，请保持背向，例如「' + s.action.zh + '」。'
    if (s.id === 'M01' && /写实|真实|肌肉|皮肤|手指|脚趾|加粗|变粗|粗细|realistic|muscle|skin|finger|toes|thicken/.test(v))
      return '火柴人始终保持等宽线条，请用线段的夹角表现动作。'
    if (s.id === 'M06' && /内部|纹理|花纹|透视|透明|细节|透光|transparen|texture|pattern|internal|detail/.test(v))
      return '剪影内部保持实色，请用外轮廓和留白表现动作。'
    if (s.id === 'M05' && /折叠|折纸|褶皱|揉皱|立体|卷起|fold|crumple|3d/.test(v))
      return '剪纸人保持纸面平整，请改为沿纸面平移或摆动。'
    if (s.id === 'M15' && (/手|臂|挥|拍掌|鼓掌|拥抱|hands?|wave|clap|hug/.test(v) || /\barms?\b/i.test(value)))
      return '团子只有两只小脚，可以轻跳或倾斜身体。'
    if (s.id === 'M16' && /手|臂|脚|腿|爪|胡须|迈步|行走|跑步|paw|leg|feet|foot|whisker|walk|run|hand/.test(v))
      return '幽灵猫保持悬浮，请用衣摆或尾尖传情。'
    return ''
  }
  const pair = (make) => ({ zh: make('zh'), en: make('en') })
  function pack(data, s, edits = {}) {
    const action = edits.action?.trim(), scene = edits.scene?.trim()
    const actionEn = edits.actionEn?.trim(), sceneEn = edits.sceneEn?.trim()
    for (const value of [action, scene, actionEn, sceneEn]) {
      const issue = value && conflict(s, value)
      if (issue) throw Error(issue)
    }
    const edited = (zh, en, original) => ({
      zh: zh || en || original.zh, en: en || zh || original.en,
    })
    const shot = {
      ...s,
      pose: action || actionEn ? pair((l) => l === 'zh'
        ? '仅取这个动作中最清楚的一个瞬间「' + (action || actionEn) + '」，不画过程'
        : 'Freeze one readable instant of this action only (' + (actionEn || action) + ')') : s.pose,
      action: edited(action, actionEn, s.action),
      scene: edited(scene, sceneEn, s.scene),
      rule: data.faces[s.face].rule,
    }
    if (action || actionEn) {
      shot.start = { zh: '保持动作前的准备姿势', en: 'Hold the starting pose for the action' }
      shot.end = { zh: '动作收势，稳定停留在自然的结束姿态', en: 'Finish the action and hold a natural resting pose' }
    }
    function prompt(video, l) {
      const en = l === 'en'
      const task = video ? (en ? 'One continuous 6-second shot, 1:1.' : '1:1，6 秒单镜头。')
        : (en ? 'One still image, 1:1.' : '1:1 单张定格画面。')
      const subject = en ? 'One ' + s.en.toLowerCase() + '. ' : '单个' + s.name + '。'
      const body = subject + s.identity[l] + (en ? '. ' : '。') + s.medium[l] + (en ? '.' : '。')
      const place = (en ? 'Setting — ' : '场景 · ') + shot.scene[l]
      const frame = (en ? 'Full figure with margins, ' : '全身留边，') + (video ? s.camera[l] : s.frame[l])
      const motion = video ? (en
        ? '0–1s — ' + shot.start.en + '.\n1–5s — ' + shot.action.en + '. ' + s.perform.en + '.\n5–6s — ' + shot.end.en + '.'
        : '0–1 秒 · ' + shot.start.zh + '。\n1–5 秒 · ' + shot.action.zh + '。' + s.perform.zh + '。\n5–6 秒 · ' + shot.end.zh + '。')
        : (en ? 'Pose — ' : '姿态 · ') + shot.pose[l]
      const lock = video
        ? (en ? 'Keep proportions, material and part count fixed across frames. No flicker, morphing or extra limbs. '
          : '逐帧保持比例、材质与部件数量，不闪烁、不变形、不增生肢体。') : ''
      return [task, body, place, motion, frame, lock + shot.rule[l]].join('\n')
    }
    shot.prompts = { image: pair((l) => prompt(false, l)), video: pair((l) => prompt(true, l)) }
    return shot
  }
  return { search, conflict, pack }
})()
if (typeof module !== 'undefined') module.exports = Minimal
