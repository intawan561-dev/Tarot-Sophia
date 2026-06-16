/* -------------------------------------------------------------
   TAROT SOPHIA - APPLICATION LOGIC (app.js)
   ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    // ตรวจสอบการโหลดข้อมูลไพ่จาก data.js
    if (typeof tarotDeck === 'undefined') {
        console.error("ไม่สามารถโหลดฐานข้อมูลไพ่ยิปซีได้ กรุณาตรวจสอบไฟล์ data.js");
        return;
    }

    // ---------------------------------------------------------
    // 1. การจัดการสถานะของระบบ (Application State)
    // ---------------------------------------------------------
    let shuffledDeck = [];
    let currentSpread = 'daily';
    let drawnCards = {}; // โครงสร้าง: { slotIndex: { card: cardObj, isReversed: bool, isFlipped: bool } }
    let selectedSlotIndexForModal = null;

    // ข้อมูลสเปรดไพ่
    const spreadConfigs = {
        'daily': {
            name: 'ไพ่รายวัน (1 ใบ)',
            class: 'spread-daily',
            slots: [
                { index: 0, label: 'ตัวตนและพลังงานของคุณในวันนี้', class: 'slot-1' }
            ]
        },
        'three-cards': {
            name: 'อดีต ปัจจุบัน อนาคต (3 ใบ)',
            class: 'spread-three',
            slots: [
                { index: 0, label: '1. อดีต / รากฐานของเรื่องราว', class: 'slot-1' },
                { index: 1, label: '2. ปัจจุบัน / สถานการณ์จริงตอนนี้', class: 'slot-2' },
                { index: 2, label: '3. อนาคต / แนวโน้มที่จะเกิดขึ้น', class: 'slot-3' }
            ]
        },
        'choice': {
            name: 'ทางเลือกคู่ขนาน (3 ใบ)',
            class: 'spread-three',
            slots: [
                { index: 0, label: '1. ทางเลือก A (Option A)', class: 'slot-1' },
                { index: 1, label: '2. ทางเลือก B (Option B)', class: 'slot-2' },
                { index: 2, label: '3. คำเตือน / คำแนะนำในการเลือก', class: 'slot-3' }
            ]
        },
        'celtic-cross': {
            name: 'เซลติกครอส (10 ใบ)',
            class: 'spread-celtic',
            slots: [
                { index: 0, label: '1. ตัวตน / ปัจจุบัน', class: 'slot-1' },
                { index: 1, label: '2. อุปสรรค / สิ่งขัดขวาง', class: 'slot-2' },
                { index: 2, label: '3. ฐานใจ / จิตใต้สำนึก', class: 'slot-3' },
                { index: 3, label: '4. อดีตที่เพิ่งผ่านมา', class: 'slot-4' },
                { index: 4, label: '5. อนาคตที่คิดหวังไว้', class: 'slot-5' },
                { index: 5, label: '6. อนาคตอันใกล้', class: 'slot-6' },
                { index: 6, label: '7. ปัจจัยภายใน / ตัวตนจริง', class: 'slot-7' },
                { index: 7, label: '8. ปัจจัยภายนอก / คนรอบข้าง', class: 'slot-8' },
                { index: 8, label: '9. ความหวังและความกังวล', class: 'slot-9' },
                { index: 9, label: '10. ผลสรุปสุดท้าย', class: 'slot-10' }
            ]
        }
    };

    // ---------------------------------------------------------
    // 2. DOM Elements Selection
    // ---------------------------------------------------------
    // เมนูนำทาง
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.app-section');
    const mobileNavBtn = document.getElementById('mobileNavBtn');
    const navMenu = document.querySelector('.nav-menu');

    // ส่วนสเปรดทำนายไพ่
    const spreadBtnCards = document.querySelectorAll('.spread-btn-card');
    const boardLayout = document.getElementById('boardLayout');
    const shuffleBtn = document.getElementById('shuffleBtn');
    const resetBoardBtn = document.getElementById('resetBoardBtn');
    const mysticDeck = document.getElementById('mysticDeck');
    const deckStatus = document.getElementById('deckStatus');
    const predictionFormPanel = document.getElementById('predictionFormPanel');
    const predictionJournalForm = document.getElementById('predictionJournalForm');
    const journalQuestionInput = document.getElementById('journalQuestion');
    const journalNotesInput = document.getElementById('journalNotes');

    // สมุดบันทึกประวัติ
    const journalList = document.getElementById('journalList');
    const journalSearch = document.getElementById('journalSearch');
    const statTotal = document.getElementById('statTotal');
    const statAccuracy = document.getElementById('statAccuracy');

    // คลังความรู้
    const studyGrid = document.getElementById('studyGrid');
    const studySearch = document.getElementById('studySearch');
    const elementFilters = document.getElementById('elementFilters');

    // เกมฝึกจำ
    const quizStartPanel = document.getElementById('quizStartPanel');
    const quizActivePanel = document.getElementById('quizActivePanel');
    const quizResultPanel = document.getElementById('quizResultPanel');
    const quizQuestionNum = document.getElementById('quizQuestionNum');
    const quizScoreTracker = document.getElementById('quizScoreTracker');
    const quizQuestionArea = document.getElementById('quizQuestionArea');
    const quizOptionsList = document.getElementById('quizOptionsList');
    const quizNextBtn = document.getElementById('quizNextBtn');
    const quizProgressFill = document.getElementById('quizProgressFill');
    const quizFinalScore = document.getElementById('quizFinalScore');
    const quizResultTitle = document.getElementById('quizResultTitle');
    const quizResultFeedback = document.getElementById('quizResultFeedback');
    const quizRestartBtn = document.getElementById('quizRestartBtn');

    // Modal ไพ่เจาะลึก
    const cardDetailModal = document.getElementById('cardDetailModal');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    // ---------------------------------------------------------
    // 3. ระบบเปลี่ยนหน้า Single Page Application (SPA Navigation)
    // ---------------------------------------------------------
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const target = item.getAttribute('data-target');
            
            // เปลี่ยนคลาส active ของเมนู
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');

            // เปลี่ยนการแสดงผลของหน้าจอหลัก
            sections.forEach(sec => sec.classList.remove('active-section'));
            document.getElementById(target).classList.add('active-section');

            // ซ่อน Mobile Menu หลังคลิก
            navMenu.classList.remove('show');

            // โหลดข้อมูลเฉพาะหน้าเมื่อเปิด
            if (target === 'journal-section') {
                renderJournalEntries();
            } else if (target === 'study-section') {
                renderStudyGrid(tarotDeck);
            }
        });
    });

    // ปุ่มแฮมเบอร์เกอร์ในมือถือ
    mobileNavBtn.addEventListener('click', () => {
        navMenu.classList.toggle('show');
    });

    // ---------------------------------------------------------
    // 4. ระบบการควบคุมสำรับไพ่และการเปิดไพ่ (Tarot Board System)
    // ---------------------------------------------------------
    
    // ตั้งสำรับไพ่ใหม่และสับไพ่
    function initializeDeck() {
        shuffledDeck = [...tarotDeck];
        shuffle(shuffledDeck);
        deckStatus.textContent = `ไพ่ในสำรับเหลือ ${shuffledDeck.length} ใบ`;
    }

    // ฟังก์ชันสับไพ่แบบสุ่ม Fisher-Yates
    function shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    // ทำการสับไพ่ในหน้าหลัก
    shuffleBtn.addEventListener('click', () => {
        // แอนิเมชันปุ่มและกองไพ่
        mysticDeck.classList.add('animating');
        initializeDeck();
        setTimeout(() => {
            mysticDeck.classList.remove('animating');
            alert("สับไพ่ชุด Major Arcana 22 ใบ เรียบร้อยแล้ว!");
        }, 800);
    });

    // เปลี่ยนรูปแบบสเปรดไพ่
    spreadBtnCards.forEach(card => {
        card.addEventListener('click', () => {
            spreadBtnCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            
            currentSpread = card.getAttribute('data-spread');
            resetBoard();
        });
    });

    // ล้างกระดานทำนาย
    function resetBoard() {
        drawnCards = {};
        initializeDeck();
        renderBoardSlots();
        predictionFormPanel.classList.remove('show');
        predictionJournalForm.reset();
    }

    resetBoardBtn.addEventListener('click', resetBoard);

    // เรนเดอร์ช่องสล็อตวางไพ่ตามรูปแบบสเปรด
    function renderBoardSlots() {
        const config = spreadConfigs[currentSpread];
        boardLayout.innerHTML = '';
        boardLayout.className = `board-layout ${config.class}`;

        config.slots.forEach(slot => {
            const slotEl = document.createElement('div');
            slotEl.className = `card-slot ${slot.class}`;
            slotEl.setAttribute('data-slot-index', slot.index);
            slotEl.innerHTML = `
                <div class="card-slot-label">${slot.label}</div>
                <div class="card-placeholder-content" style="opacity: 0.3; font-size: 1.8rem; pointer-events: none;">
                    <i class="fa-solid fa-sparkles"></i>
                </div>
            `;
            // ดักฟังก์ชันคลิกที่สล็อตเพื่อจั่วไพ่วางลงสล็อตโดยตรง
            slotEl.addEventListener('click', () => {
                if (!drawnCards[slot.index]) {
                    drawCardToSlot(slot.index);
                }
            });
            boardLayout.appendChild(slotEl);
        });
    }

    // คลิกจเะจั่วจากกองไพ่หลักลงในช่องว่างถัดไป
    mysticDeck.addEventListener('click', () => {
        const config = spreadConfigs[currentSpread];
        // หาช่องสล็อตที่ว่างช่องแรกที่ยังไม่มีการวางการ์ด
        const nextEmptySlot = config.slots.find(slot => !drawnCards[slot.index]);

        if (nextEmptySlot) {
            drawCardToSlot(nextEmptySlot.index);
        } else {
            alert("คุณวางไพ่เต็มทุกช่องบนบอร์ดเรียบร้อยแล้ว! กรุณาเปิดการ์ดเพื่ออ่านคำทำนาย");
        }
    });

    // ฟังก์ชันจั่วไพ่วางลงตำแหน่งสล็อตที่ระบุ
    function drawCardToSlot(slotIndex) {
        if (shuffledDeck.length === 0) {
            alert("ไพ่หมดสำรับแล้ว! กรุณารีเซ็ตกระดานเพื่อเริ่มใหม่");
            return;
        }

        const card = shuffledDeck.pop();
        // สุ่มหาว่าไพ่ใบนี้เป็น Upright (ปกติ 70%) หรือ Reversed (กลับหัว 30%)
        const isReversed = Math.random() < 0.3;

        drawnCards[slotIndex] = {
            card: card,
            isReversed: isReversed,
            isFlipped: false
        };

        // อัปเดตจำนวนไพ่ในสำรับ
        deckStatus.textContent = `ไพ่ในสำรับเหลือ ${shuffledDeck.length} ใบ`;

        // สร้าง Element การ์ดทาโรต์ 3D
        const slotEl = boardLayout.querySelector(`[data-slot-index="${slotIndex}"]`);
        slotEl.innerHTML = `
            <div class="card-slot-label">${spreadConfigs[currentSpread].slots[slotIndex].label}</div>
            <div class="card-container ${isReversed ? 'reversed' : ''}" id="card-wrap-${slotIndex}">
                <div class="card-inner">
                    <!-- หลังการ์ด -->
                    <div class="card-back-face">
                        <div class="card-back-inner"></div>
                    </div>
                    <!-- หน้าการ์ด -->
                    <div class="card-front-face">
                        <span class="card-num-text ${isReversed ? 'reversed-marker' : ''}">${card.roman} ${isReversed ? '(&#8595;)' : ''}</span>
                        <div class="card-visual-icon"><i class="fa-solid ${card.icon}"></i></div>
                        <div>
                            <div class="card-name-en">${card.nameEn}</div>
                            <div class="card-name-th">${isReversed ? '[กลับหัว]' : ''} ${card.nameTh.split(' / ')[0]}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // สั่งให้ไฮไลต์สล็อตหายไป
        slotEl.classList.remove('highlight');

        // ดักเหตุการณ์คลิกที่ตัวการ์ดเพื่อพลิก (Reveal)
        const cardWrap = document.getElementById(`card-wrap-${slotIndex}`);
        cardWrap.addEventListener('click', (e) => {
            e.stopPropagation(); // ไม่ให้คลิกซ้ำซ้อนกับสล็อตหลัก
            revealCard(slotIndex);
        });
    }

    // พลิกไพ่โชว์ความหมาย
    function revealCard(slotIndex) {
        const drawn = drawnCards[slotIndex];
        if (!drawn || drawn.isFlipped) {
            // ถ้าหงายอยู่แล้ว ให้คลิกเพื่อเปิดดูรายละเอียดคำพยากรณ์เจาะลึก
            if (drawn && drawn.isFlipped) {
                openCardDetailModal(drawn.card.id, drawn.isReversed);
            }
            return;
        }

        drawn.isFlipped = true;
        const cardWrap = document.getElementById(`card-wrap-${slotIndex}`);
        cardWrap.classList.add('flipped');

        // เช็กว่าไพ่ทุกใบในสเปรดหงายครบถ้วนหรือยัง
        checkAllCardsRevealed();
    }

    // ตรวจสอบความถูกต้องของการหงายไพ่ครบถ้วนบนบอร์ด
    function checkAllCardsRevealed() {
        const slots = spreadConfigs[currentSpread].slots;
        const allRevealed = slots.every(slot => drawnCards[slot.index] && drawnCards[slot.index].isFlipped);
        
        if (allRevealed) {
            // เปิดหน้าต่างบันทึกข้อมูลทำนายลง Journal ทันที
            setTimeout(() => {
                predictionFormPanel.classList.add('show');
                predictionFormPanel.scrollIntoView({ behavior: 'smooth' });
            }, 600);
        }
    }

    // ---------------------------------------------------------
    // 5. ระบบสมุดบันทึกประวัติฝึกพยากรณ์ (Prediction Journal Logs)
    // ---------------------------------------------------------
    
    // โหลดประวัติพยากรณ์ทั้งหมดจาก LocalStorage
    function getJournalData() {
        const data = localStorage.getItem('tarotJournal');
        return data ? JSON.parse(data) : [];
    }

    // บันทึกความถูกต้องและฟีดแบ็กของการทำนายกลับมาที่รายการเดิม
    function saveJournalData(data) {
        localStorage.setItem('tarotJournal', JSON.stringify(data));
    }

    // จัดการการส่งฟอร์มเพื่อบันทึกคำทำนาย
    predictionJournalForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const question = journalQuestionInput.value.trim();
        const notes = journalNotesInput.value.trim();
        
        if (!question || !notes) return;

        // ดึงข้อมูลไพ่ที่ออกทั้งหมดบนบอร์ด
        const drawnList = [];
        const slots = spreadConfigs[currentSpread].slots;
        slots.forEach(slot => {
            const item = drawnCards[slot.index];
            if (item) {
                drawnList.push({
                    slotLabel: slot.label,
                    cardId: item.card.id,
                    nameEn: item.card.nameEn,
                    nameTh: item.card.nameTh,
                    icon: item.card.icon,
                    isReversed: item.isReversed
                });
            }
        });

        const newEntry = {
            id: Date.now(),
            date: new Date().toLocaleDateString('th-TH', {
                year: 'numeric', month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit'
            }),
            spreadName: spreadConfigs[currentSpread].name,
            question: question,
            notes: notes,
            drawnCards: drawnList,
            actualOutcome: '',
            isAccurate: null // null=ยังไม่ประเมิน, true=แม่น, false=ไม่แม่น
        };

        const journal = getJournalData();
        journal.unshift(newEntry);
        saveJournalData(journal);

        alert("บันทึกประวัติการทายลงสมุดบันทึกเรียบร้อยแล้ว! สามารถสับไพ่และเริ่มคำถามใหม่ได้เสมอ");
        resetBoard();
        
        // พาผู้ใช้ย้ายหน้าไปยังสมุดบันทึก (Journal View) เพื่อตรวจความถูกต้อง
        document.querySelector('[data-target="journal-section"]').click();
    });

    // แสดงประวัติการทำนายในหน้าจอหลัก
    function renderJournalEntries(filteredData = null) {
        const journal = filteredData || getJournalData();
        journalList.innerHTML = '';
        
        // คำนวณสถิติ
        updateJournalStats(getJournalData());

        if (journal.length === 0) {
            journalList.innerHTML = `
                <div class="glass-panel" style="text-align: center; color: var(--text-muted); padding: 40px;">
                    <i class="fa-solid fa-book-open" style="font-size: 3rem; color: var(--border-color); margin-bottom: 15px;"></i>
                    <h3>ยังไม่มีบันทึกการทำนาย</h3>
                    <p style="font-weight: 400; margin-top: 5px;">เริ่มบันทึกครั้งแรกของคุณโดยการเปิดสเปรดไพ่ที่หน้าระบบทำนายไพ่</p>
                </div>
            `;
            return;
        }

        journal.forEach((entry, index) => {
            const cardEl = document.createElement('div');
            let accuracyClass = '';
            let accuracyBadge = '';
            
            if (entry.isAccurate === true) {
                accuracyClass = 'accurate';
                accuracyBadge = '<span class="accurate-label"><i class="fa-solid fa-circle-check"></i> แม่นยำ</span>';
            } else if (entry.isAccurate === false) {
                accuracyClass = 'inaccurate';
                accuracyBadge = '<span class="inaccurate-label"><i class="fa-solid fa-circle-xmark"></i> คลาดเคลื่อน</span>';
            }

            cardEl.className = `journal-card ${accuracyClass}`;
            
            // สร้าง Badge ไพ่ที่ดึงได้
            let drawnBadgesHtml = '';
            entry.drawnCards.forEach(c => {
                drawnBadgesHtml += `
                    <span class="drawn-card-badge">
                        <i class="fa-solid ${c.icon}"></i>
                        <strong>${c.nameEn}</strong> ${c.isReversed ? '<span class="reversed-marker">(กลับหัว)</span>' : ''} - <small>${c.slotLabel.split('.')[0]}</small>
                    </span>
                `;
            });

            cardEl.innerHTML = `
                <div class="journal-card-header">
                    <div>
                        <h3>คำถาม: ${entry.question}</h3>
                        <div class="journal-meta">
                            <span><i class="fa-solid fa-table-cells-large"></i> สเปรด: ${entry.spreadName}</span> | 
                            <span><i class="fa-solid fa-calendar-days"></i> วันที่: ${entry.date}</span>
                        </div>
                    </div>
                    <div>${accuracyBadge}</div>
                </div>

                <div class="journal-drawn-row">
                    ${drawnBadgesHtml}
                </div>

                <div class="journal-detail-block">
                    <h4><i class="fa-solid fa-user-pen"></i> การแปลความหมายและการพยากรณ์ของคุณ:</h4>
                    <p>${entry.notes}</p>
                </div>

                ${entry.actualOutcome ? `
                <div class="journal-detail-block" style="border-left: 3px solid var(--gold);">
                    <h4><i class="fa-solid fa-circle-info"></i> ผลลัพธ์จริงที่เกิดขึ้นในภายหลัง:</h4>
                    <p>${entry.actualOutcome}</p>
                </div>
                ` : ''}

                <!-- ส่วนประเมินย้อนหลัง -->
                <div class="journal-feedback-panel">
                    <form class="journal-feedback-form" data-entry-id="${entry.id}">
                        <div class="feedback-row">
                            <label class="feedback-check-label">
                                <input type="checkbox" class="feedback-accurate-check" ${entry.isAccurate === true ? 'checked' : ''}>
                                <span>คำพยากรณ์นี้เกิดขึ้นจริงและแม่นยำ</span>
                            </label>
                            <input type="text" class="feedback-text-input" placeholder="บันทึกเหตุการณ์จริงหรือผลลัพธ์ที่เกิดขึ้นจริง..." value="${entry.actualOutcome}">
                            <button type="submit" class="btn btn-secondary btn-sm" style="width: auto;">
                                <i class="fa-solid fa-floppy-disk"></i> บันทึกผลลัพธ์
                            </button>
                        </div>
                    </form>
                </div>

                <div class="journal-actions">
                    <button class="btn btn-danger btn-sm delete-journal-btn" data-entry-id="${entry.id}">
                        <i class="fa-solid fa-trash-can"></i> ลบบันทึกนี้
                    </button>
                </div>
            `;

            // จัดการส่งฟอร์มฟีดแบ็กจริง
            const feedbackForm = cardEl.querySelector('.journal-feedback-form');
            feedbackForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const checkbox = feedbackForm.querySelector('.feedback-accurate-check');
                const outcomeText = feedbackForm.querySelector('.feedback-text-input').value.trim();
                
                updateJournalEntry(entry.id, outcomeText, checkbox.checked);
            });

            // ปุ่มลบรายการบันทึก
            const deleteBtn = cardEl.querySelector('.delete-journal-btn');
            deleteBtn.addEventListener('click', () => {
                if (confirm("คุณต้องการลบบันทึกประวัติคำทำนายนี้ใช่หรือไม่?")) {
                    deleteJournalEntry(entry.id);
                }
            });

            journalList.appendChild(cardEl);
        });
    }

    // บันทึกฟีดแบ็กผลลัพธ์ย้อนหลัง
    function updateJournalEntry(id, outcomeText, isAccurate) {
        const journal = getJournalData();
        const entry = journal.find(e => e.id === id);
        
        if (entry) {
            entry.actualOutcome = outcomeText;
            entry.isAccurate = isAccurate ? true : (outcomeText ? false : null);
            saveJournalData(journal);
            alert("บันทึกการประเมินและผลลัพธ์จริงเรียบร้อยแล้ว!");
            renderJournalEntries();
        }
    }

    // ลบบันทึก
    function deleteJournalEntry(id) {
        let journal = getJournalData();
        journal = journal.filter(e => e.id !== id);
        saveJournalData(journal);
        renderJournalEntries();
    }

    // อัปเดตสถิติความแม่นยำ
    function updateJournalStats(journal) {
        const total = journal.length;
        const evaluated = journal.filter(e => e.isAccurate !== null);
        const accurate = journal.filter(e => e.isAccurate === true);
        
        statTotal.textContent = total;
        if (evaluated.length === 0) {
            statAccuracy.textContent = '0%';
        } else {
            const accRate = Math.round((accurate.length / evaluated.length) * 100);
            statAccuracy.textContent = `${accRate}% (จากที่ประเมินแล้ว ${evaluated.length} ครั้ง)`;
        }
    }

    // ระบบค้นหาประวัติ
    journalSearch.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        const journal = getJournalData();
        
        const filtered = journal.filter(entry => {
            return entry.question.toLowerCase().includes(query) || 
                   entry.notes.toLowerCase().includes(query) || 
                   entry.spreadName.toLowerCase().includes(query) ||
                   entry.drawnCards.some(c => c.nameEn.toLowerCase().includes(query) || c.nameTh.toLowerCase().includes(query));
        });
        
        renderJournalEntries(filtered);
    });

    // ---------------------------------------------------------
    // 6. ระบบคลังความรู้พจนานุกรมไพ่ (Study Guide View)
    // ---------------------------------------------------------
    function renderStudyGrid(cards) {
        studyGrid.innerHTML = '';
        
        if (cards.length === 0) {
            studyGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 40px;">
                    <h3>ไม่พบข้อมูลไพ่ทาโรต์ที่คุณค้นหา</h3>
                </div>
            `;
            return;
        }

        cards.forEach(card => {
            const cardEl = document.createElement('div');
            cardEl.className = 'study-card';
            cardEl.innerHTML = `
                <div class="study-card-head">
                    <div>
                        <h3 class="study-card-title-en">${card.nameEn}</h3>
                        <div class="study-card-title-th">${card.nameTh}</div>
                    </div>
                    <span class="study-card-num">${card.roman}</span>
                </div>
                <div class="study-card-element">ธาตุ: ${card.element}</div>
                <div class="study-card-body" style="margin-top: 12px;">
                    <div class="study-keywords-row">
                        <span class="meaning-badge badge-upright">ปกติ</span>
                        <span style="font-size: 0.85rem; color: var(--text-color);">${card.uprightKeywords.slice(0, 3).join(', ')}</span>
                    </div>
                    <div class="study-keywords-row" style="margin-top: 4px;">
                        <span class="meaning-badge badge-reversed">กลับหัว</span>
                        <span style="font-size: 0.85rem; color: var(--text-muted);">${card.reversedKeywords.slice(0, 3).join(', ')}</span>
                    </div>
                </div>
            `;

            // ดักคลิกเพื่อเปิดรายละเอียดเจาะลึก
            cardEl.addEventListener('click', () => {
                openCardDetailModal(card.id, false);
            });

            studyGrid.appendChild(cardEl);
        });
    }

    // การค้นหาและตัวกรองประเภทไพ่ใน Study Guide
    let studySearchQuery = '';
    let studyElementFilter = 'all';

    function applyStudyFilters() {
        let filtered = [...tarotDeck];

        if (studySearchQuery) {
            filtered = filtered.filter(card => {
                return card.nameEn.toLowerCase().includes(studySearchQuery) || 
                       card.nameTh.toLowerCase().includes(studySearchQuery) || 
                       card.uprightKeywords.some(kw => kw.toLowerCase().includes(studySearchQuery)) ||
                       card.reversedKeywords.some(kw => kw.toLowerCase().includes(studySearchQuery)) ||
                       card.meanings.general.upright.toLowerCase().includes(studySearchQuery);
            });
        }

        if (studyElementFilter !== 'all') {
            filtered = filtered.filter(card => card.element === studyElementFilter);
        }

        renderStudyGrid(filtered);
    }

    studySearch.addEventListener('input', (e) => {
        studySearchQuery = e.target.value.toLowerCase().trim();
        applyStudyFilters();
    });

    const filterTabs = elementFilters.querySelectorAll('.filter-tab');
    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            studyElementFilter = tab.getAttribute('data-element');
            applyStudyFilters();
        });
    });

    // ---------------------------------------------------------
    // 7. หน้าเกมตอบคำถามเพื่อฝึกจำ (Quiz Memory Trainer)
    // ---------------------------------------------------------
    let quizState = {
        currentQuestionIndex: 0,
        score: 0,
        questions: [],
        mode: 'card-to-keyword' // 'card-to-keyword' หรือ 'keyword-to-card'
    };

    const quizModeBtns = document.querySelectorAll('.quiz-mode-btn');
    quizModeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = btn.getAttribute('data-mode');
            startQuiz(mode);
        });
    });

    function startQuiz(mode) {
        quizState.mode = mode;
        quizState.score = 0;
        quizState.currentQuestionIndex = 0;
        quizState.questions = generateQuizQuestions(mode);

        quizStartPanel.classList.add('hide');
        quizResultPanel.classList.add('hide');
        quizActivePanel.classList.remove('hide');

        loadQuizQuestion();
    }

    // สร้างคำถาม 10 ข้อแบบสุ่ม
    function generateQuizQuestions(mode) {
        const pool = [...tarotDeck];
        shuffle(pool);
        const selectedCards = pool.slice(0, 10);
        
        return selectedCards.map(correctCard => {
            // ดึงไพ่อื่นๆ มาทำเป็นตัวเลือกผิด 3 ใบ
            const incorrectOptions = tarotDeck
                .filter(c => c.id !== correctCard.id)
                .sort(() => 0.5 - Math.random())
                .slice(0, 3);
            
            const options = [correctCard, ...incorrectOptions];
            shuffle(options); // สลับลำดับตัวเลือกตอบ

            return {
                correctAnswer: correctCard,
                options: options
            };
        });
    }

    // โหลดหน้าแสดงผลคำถามทีละข้อ
    function loadQuizQuestion() {
        quizNextBtn.classList.add('hide');
        
        const qIndex = quizState.currentQuestionIndex;
        const totalQ = quizState.questions.length;
        const currentQ = quizState.questions[qIndex];
        
        // อัปเดต Progress Bar
        const progressPct = ((qIndex + 1) / totalQ) * 100;
        quizProgressFill.style.width = `${progressPct}%`;
        
        quizQuestionNum.textContent = `ข้อที่ ${qIndex + 1} / ${totalQ}`;
        quizScoreTracker.textContent = `คะแนนสะสม: ${quizState.score}`;

        quizQuestionArea.innerHTML = '';
        quizOptionsList.innerHTML = '';

        if (quizState.mode === 'card-to-keyword') {
            // โจทย์แสดงหน้าไพ่ ถามหาความหมายคีย์เวิร์ด
            quizQuestionArea.innerHTML = `
                <div class="quiz-question-title">ไพ่ใบนี้ มีความหมายปกติ (Upright) ตรงกับกลุ่มคำสำคัญใด?</div>
                <div class="quiz-question-card-placeholder">
                    <span class="card-num-text">${currentQ.correctAnswer.roman}</span>
                    <i class="fa-solid ${currentQ.correctAnswer.icon} text-gold" style="font-size:3rem; margin: 15px 0;"></i>
                    <div class="card-name-en" style="font-size:0.95rem;">${currentQ.correctAnswer.nameEn}</div>
                    <div class="card-name-th" style="font-size:0.8rem; margin-top:2px;">${currentQ.correctAnswer.nameTh.split(' / ')[0]}</div>
                </div>
            `;

            // สร้างตัวเลือกตอบความหมาย
            currentQ.options.forEach(opt => {
                const btn = document.createElement('button');
                btn.className = 'quiz-option-btn';
                btn.innerHTML = `<i class="fa-regular fa-circle"></i> &nbsp; ${opt.uprightKeywords.join(', ')}`;
                btn.addEventListener('click', () => selectQuizAnswer(btn, opt.id === currentQ.correctAnswer.id));
                quizOptionsList.appendChild(btn);
            });

        } else {
            // โจทย์แสดงกลุ่มคำสำคัญ ถามว่าคือไพ่ใบใด
            quizQuestionArea.innerHTML = `
                <div class="quiz-question-title" style="margin-bottom: 5px;">กลุ่มคำสำคัญความหมายปกติเหล่านี้เป็นของไพ่ใบใด?</div>
                <div class="quiz-keywords-prompt" style="font-size: 1.4rem; color: var(--gold-light); margin: 20px 0; font-weight:800; padding:15px; border: 1px dashed var(--border-color); border-radius:10px;">
                    "${currentQ.correctAnswer.uprightKeywords.join(', ')}"
                </div>
            `;

            // สร้างตัวเลือกตอบชื่อไพ่
            currentQ.options.forEach(opt => {
                const btn = document.createElement('button');
                btn.className = 'quiz-option-btn';
                btn.innerHTML = `<i class="fa-regular fa-star"></i> &nbsp; <strong>${opt.nameEn}</strong> - ${opt.nameTh}`;
                btn.addEventListener('click', () => selectQuizAnswer(btn, opt.id === currentQ.correctAnswer.id));
                quizOptionsList.appendChild(btn);
            });
        }
    }

    // คลิกเลือกคำตอบ
    function selectQuizAnswer(selectedBtn, isCorrect) {
        // ล็อกไม่ให้คลิกปุ่มอื่นซ้ำได้อีก
        const allButtons = quizOptionsList.querySelectorAll('.quiz-option-btn');
        allButtons.forEach(btn => btn.disabled = true);

        const currentQ = quizState.questions[quizState.currentQuestionIndex];

        if (isCorrect) {
            selectedBtn.classList.add('correct');
            selectedBtn.querySelector('i').className = 'fa-solid fa-circle-check';
            quizState.score++;
            quizScoreTracker.textContent = `คะแนนสะสม: ${quizState.score}`;
        } else {
            selectedBtn.classList.add('wrong');
            selectedBtn.querySelector('i').className = 'fa-solid fa-circle-xmark';
            
            // ชี้ตัวเลือกที่ถูกต้องด้วยสีเขียว
            allButtons.forEach(btn => {
                const isCorrectBtn = quizState.mode === 'card-to-keyword' 
                    ? btn.textContent.includes(currentQ.correctAnswer.uprightKeywords[0])
                    : btn.textContent.includes(currentQ.correctAnswer.nameEn);
                if (isCorrectBtn) {
                    btn.classList.add('correct');
                }
            });
        }

        // โชว์ปุ่มถัดไป
        quizNextBtn.classList.remove('hide');
    }

    // ไปข้อถัดไปหรือแสดงสรุป
    quizNextBtn.addEventListener('click', () => {
        quizState.currentQuestionIndex++;
        
        if (quizState.currentQuestionIndex < quizState.questions.length) {
            loadQuizQuestion();
        } else {
            showQuizResults();
        }
    });

    // สรุปผลลัพธ์การเล่นควิซ
    function showQuizResults() {
        quizActivePanel.classList.add('hide');
        quizResultPanel.classList.remove('hide');

        quizFinalScore.textContent = quizState.score;
        
        if (quizState.score === 10) {
            quizResultTitle.textContent = "ศาสตร์ทาโรต์ผู้เชี่ยวชาญ! 🏆";
            quizResultFeedback.textContent = "น่าทึ่งมาก! คุณจดจำความหมายคีย์เวิร์ดของไพ่ Major Arcana ทั้ง 22 ใบได้อย่างแม่นยำร้อยเปอร์เซ็นต์ พร้อมเข้าสู่การทำนายจริงแล้ว!";
        } else if (quizState.score >= 7) {
            quizResultTitle.textContent = "ยอดเยี่ยมมาก! ✨";
            quizResultFeedback.textContent = "ยอดเยี่ยม! คุณจำรายละเอียดส่วนใหญ่ได้ดีมาก มีข้อสับสนเล็กน้อยเท่านั้น ฝึกทำนายบ่อยๆ จะช่วยพัฒนาความต่อเนื่องขึ้น";
        } else if (quizState.score >= 5) {
            quizResultTitle.textContent = "ผ่านครึ่งทางแล้ว! 🔮";
            quizResultFeedback.textContent = "ผ่านเกณฑ์! คุณพอจดจำภาพรวมได้บ้าง แนะนำให้เปิดคลังความรู้ทบทวนเพิ่มเติมสม่ำเสมอจะช่วยให้คุณจำภาพได้ดีกว่าเดิม";
        } else {
            quizResultTitle.textContent = "สู้ต่อไปในเส้นทาง! 🕯️";
            quizResultFeedback.textContent = "ไม่เป็นไรครับ! ศาสตร์ทาโรต์ต้องใช้การซึมซับภาพสัญลักษณ์และคีย์เวิร์ดอย่างค่อยเป็นค่อยไป ลองเล่นทบทวนอีกครั้งเพื่อจดจำให้ดียิ่งขึ้น";
        }
    }

    // รีสตาร์ตเกมควิซ
    quizRestartBtn.addEventListener('click', () => {
        quizResultPanel.classList.add('hide');
        quizStartPanel.classList.remove('hide');
    });

    // ---------------------------------------------------------
    // 8. ระบบรายละเอียดไพ่ใน Modal เจาะลึก (Expanded Card Modal)
    // ---------------------------------------------------------
    function openCardDetailModal(cardId, isReversedContext = false) {
        const card = tarotDeck.find(c => c.id === cardId);
        if (!card) return;

        // โหลดข้อมูลลง Modal
        document.getElementById('modalCardNum').textContent = card.roman;
        document.getElementById('modalCardIcon').innerHTML = `<i class="fa-solid ${card.icon}"></i>`;
        document.getElementById('modalCardNameEn').textContent = card.nameEn;
        document.getElementById('modalCardNameTh').textContent = card.nameTh;
        document.getElementById('modalElementTag').textContent = `ธาตุ${card.element}`;
        
        document.getElementById('modalUprightKeywords').textContent = card.uprightKeywords.join(', ');
        document.getElementById('modalReversedKeywords').textContent = card.reversedKeywords.join(', ');

        // โหลดความหมายคำทำนาย
        document.getElementById('modalGenUpright').textContent = card.meanings.general.upright;
        document.getElementById('modalGenReversed').textContent = card.meanings.general.reversed;
        
        document.getElementById('modalLoveUpright').textContent = card.meanings.love.upright;
        document.getElementById('modalLoveReversed').textContent = card.meanings.love.reversed;
        
        document.getElementById('modalCareerUpright').textContent = card.meanings.career.upright;
        document.getElementById('modalCareerReversed').textContent = card.meanings.career.reversed;
        
        document.getElementById('modalCardAdvice').textContent = card.advice;

        // หากมีการเรียกดูในสถานะกลับหัว (Reversed) จากการจั่วไพ่ 
        // ให้ผู้ใช้อ่านความหมายกลับหัวได้ง่ายขึ้นโดยการทำไฮไลต์ข้อความกลับหัวไว้
        if (isReversedContext) {
            document.querySelectorAll('.badge-reversed').forEach(b => {
                b.style.boxShadow = '0 0 10px rgba(231, 76, 60, 0.8)';
            });
        } else {
            document.querySelectorAll('.badge-reversed').forEach(b => {
                b.style.boxShadow = 'none';
            });
        }

        // ตั้งค่าแท็บกลับไปที่แท็บแรก (ความหมายทั่วไป) เสมอ
        tabBtns.forEach(b => b.classList.remove('active'));
        tabBtns[0].classList.add('active');
        tabPanes.forEach(p => p.classList.remove('active-pane'));
        tabPanes[0].classList.add('active-pane');

        // แสดง Modal
        cardDetailModal.classList.add('show');
    }

    // ปิด Modal
    function closeModal() {
        cardDetailModal.classList.remove('show');
    }

    modalCloseBtn.addEventListener('click', closeModal);
    // ปิดเมื่อคลิกนอกกรอบเนื้อหา
    window.addEventListener('click', (e) => {
        if (e.target === cardDetailModal) {
            closeModal();
        }
    });

    // แท็บภายใน Modal
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const targetTab = btn.getAttribute('data-tab');
            tabPanes.forEach(pane => {
                pane.classList.remove('active-pane');
                if (pane.id === targetTab) {
                    pane.classList.add('active-pane');
                }
            });
        });
    });

    // ---------------------------------------------------------
    // 9. การเริ่มตรรกะแรกสุดเมื่อเปิดเว็บ (Initial Execution)
    // ---------------------------------------------------------
    resetBoard();
});
