
// Supabase 連線設定

const SUPABASE_URL = 'https://zsgjqykqgrmtbaoishym.supabase.co'
const SUPABASE_KEY = 'sb_publishable_roQLCZGGNPiaRLkfQM9hlA_5VeeB5jV'

let supabase = null

// 取得 HTML 元件

const writeBtn = document.getElementById('writeBtn')
const drawBtn = document.getElementById('drawBtn')
const writeDialog = document.getElementById('writeDialog')
const resultDialog = document.getElementById('resultDialog')
const writeForm = document.getElementById('writeForm')
const ornament = document.getElementById('ornament')
const flipBtn = document.getElementById('flipBtn')
const receivedCard = document.getElementById('receivedCard')
const statusText = document.getElementById('status')
const sendBtn = document.getElementById('sendBtn')
const nameInput = document.getElementById('name')
const messageInput = document.getElementById('message')

// 玩家識別碼與狀態

let senderToken = localStorage.getItem('sender_token')
let hasSent = localStorage.getItem('christmas_sent') === 'true'
let currentCard = localStorage.getItem('christmas_received') || ''
let isBusy = false

// 更新畫面

function updateScene() {
    ornament.hidden = !hasSent

    if (currentCard) {
        statusText.textContent = '你已收到一份聖誕祝福！'
    } else if (hasSent) {
        statusText.textContent = '卡片已掛上聖誕樹，點擊聖誕樹抽卡！'
    } else {
        statusText.textContent = '點擊桌上的容器，寫下一份祝福'
    }
}

updateScene()

// 點擊桌面容器：寫卡片

// 測試寫卡片介面

writeBtn.addEventListener('click', () => {
    if (isBusy) return

    if (hasSent) {
        alert('你的卡片已經送出囉！')
        return
    }

    writeDialog.showModal()
})// 送出卡片.



writeForm.addEventListener('submit', async (event) => {
    event.preventDefault()

    if (isBusy || hasSent) return

    const name = nameInput.value.trim()
    const message = messageInput.value.trim()

    if (!name || !message) {
        alert('請輸入暱稱及卡片內容！')
        return
    }

    if (!supabase || !senderToken) {
        alert('資料庫尚未完成初始化！')
        return
    }

    isBusy = true
    sendBtn.disabled = true
    sendBtn.textContent = '正在送出...'

    try {
        const { error } = await supabase.rpc('send_card', {
            p_message: `來自：${name}\n\n${message}`,
            p_sender_token: senderToken
        })

        if (error) throw error

        hasSent = true
        localStorage.setItem('christmas_sent', 'true')

        writeDialog.close()
        writeForm.reset()
        updateScene()

        // 卡片從桌面飛向聖誕樹

        const start = writeBtn.getBoundingClientRect()
        const end = ornament.getBoundingClientRect()

        const x = start.left + start.width / 2
            - end.left - end.width / 2

        const y = start.top + start.height / 2
            - end.top - end.height / 2

        ornament.animate([
            {
                transform: `translate(${x}px, ${y}px) scale(0.3)`,
                opacity: 0
            },
            {
                transform: 'translate(0, 0) scale(1)',
                opacity: 1
            }
        ], {
            duration: 1000,
            easing: 'ease-out'
        })

    } catch (error) {
        console.error(error)
        alert('寄送失敗：' + error.message)

    } finally {
        isBusy = false
        sendBtn.disabled = false
        sendBtn.textContent = '送出卡片'
    }
})

// Enter 送出，Shift + Enter 換行

messageInput.addEventListener('keydown', (event) => {
    if (
        event.key === 'Enter' &&
        !event.shiftKey &&
        !event.isComposing
    ) {
        event.preventDefault()
        writeForm.requestSubmit()
    }
})

// 顯示抽到的卡片

function showCard() {
    receivedCard.textContent = currentCard
    receivedCard.hidden = true
    flipBtn.hidden = false
    resultDialog.showModal()
}

// 點擊聖誕樹：抽取卡片

drawBtn.addEventListener('click', async () => {
    if (isBusy) return

    if (!hasSent) {
        alert('請先點擊桌上的容器寫卡片！')
        return
    }

    if (currentCard) {
        showCard()
        return
    }

    if (!supabase || !senderToken) {
        alert('資料庫尚未完成初始化！')
        return
    }

    isBusy = true
    drawBtn.disabled = true
    statusText.textContent = '正在抽取卡片...'

    try {
        const { data, error } = await supabase.rpc('draw_card', {
            p_sender_token: senderToken
        })

        if (error) throw error

        const card = Array.isArray(data) ? data[0] : data

        if (!card) {
            alert('目前沒有其他人的卡片，請稍後再來！')
            return
        }

        if (typeof card.message !== 'string' || !card.message.trim()) {
            throw new Error('卡片資料格式不正確')
        }

        currentCard = card.message

        localStorage.setItem(
            'christmas_received',
            currentCard
        )

        showCard()

    } catch (error) {
        console.error(error)
        alert('抽卡失敗：' + error.message)

    } finally {
        isBusy = false
        drawBtn.disabled = false
        updateScene()
    }
})

// 翻開卡片

flipBtn.addEventListener('click', () => {
    flipBtn.hidden = true
    receivedCard.hidden = false
})

// 初始化 Supabase

async function connectDatabase() {
    try {
        const { createClient } = await import(
            'https://esm.sh/@supabase/supabase-js@2'
        )

        if (!senderToken) {
            senderToken = crypto.randomUUID()
            localStorage.setItem('sender_token', senderToken)
        }

        supabase = createClient(
            SUPABASE_URL,
            SUPABASE_KEY
        )

        console.log('Supabase 初始化完成')

    } catch (error) {
        console.error('Supabase 初始化失敗：', error)
        statusText.textContent = '資料庫初始化失敗，請檢查網路'
    }
}

connectDatabase()
