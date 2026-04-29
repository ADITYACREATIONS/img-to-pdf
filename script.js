// ==========================================
// 1. GLOBALS & DATABASE CONFIGURATION
// ==========================================
const { jsPDF } = window.jspdf;

const supabaseUrl = 'https://bcdmlfepmlpsylqcdbft.supabase.co';
const supabaseKey = 'sb_publishable_jSiAaluPxE2CtGGnmWJQvg_oz1p1z8g'; 
const sbClient = supabase.createClient(supabaseUrl, supabaseKey);

let uploadedImages = [];
let currentSelectedRating = 5; // Default rating


// ==========================================
// 2. IMAGE TO PDF TOOL LOGIC
// ==========================================
function handleFiles(files) {
    const filesArray = Array.from(files);
    filesArray.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            uploadedImages.push({ 
                src: e.target.result, 
                rotation: 0,
                name: file.name 
            });
            renderPreview();
        };
        reader.readAsDataURL(file);
    });
    document.getElementById('dropzone').classList.add('hidden');
    document.getElementById('workspace').classList.remove('hidden');
}

function renderPreview() {
    const grid = document.getElementById('imageGrid');
    if (!grid) return; // Safety check
    grid.innerHTML = '';

    uploadedImages.forEach((imgObj, index) => {
        const card = document.createElement('div');
        card.className = "w-32 flex flex-col items-center group mb-6 md:flex-shrink-0";
        
        card.innerHTML = `
    <div class="flex justify-between w-full mb-4 px-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all">
        <div class="flex gap-3">
            <button onclick="rotateImage(${index})" 
                class="w-10 h-10 flex items-center justify-center bg-white shadow-sm border border-slate-200 rounded-full text-slate-600 active:scale-90 transition-transform">
                 <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                 </svg>
            </button>
            
            <button onclick="moveImage(${index}, -1)" 
                class="hidden md:flex w-10 h-10 items-center justify-center bg-white shadow-sm border border-slate-200 rounded-full text-slate-600 ${index === 0 ? 'invisible' : ''}">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                </svg>
            </button>
        </div>

        <button onclick="removeImage(${index})" 
            class="w-10 h-10 flex items-center justify-center bg-white shadow-sm border border-slate-200 rounded-full text-slate-400 hover:text-red-500 hover:border-red-200 active:scale-90 transition-all">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
        </button>
    </div>
    
    <div class="w-32 h-44 bg-white rounded-2xl overflow-hidden border-2 border-slate-100 shadow-md">
        <img src="${imgObj.src}" style="transform: rotate(${imgObj.rotation}deg); width: 100%; height: 100%; object-fit: contain;">
    </div>
    
    <span class="mt-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">PAGE ${index + 1}</span>
`;
        grid.appendChild(card);
    });
}

function rotateImage(index) {
    uploadedImages[index].rotation = (uploadedImages[index].rotation + 90) % 360;
    renderPreview();
}

function removeImage(index) {
    uploadedImages.splice(index, 1);
    if (uploadedImages.length === 0) resetTool();
    else renderPreview();
}

function moveImage(index, direction) {
    const newIndex = index + direction;
    if (newIndex >= 0 && newIndex < uploadedImages.length) {
        const temp = uploadedImages[index];
        uploadedImages[index] = uploadedImages[newIndex];
        uploadedImages[newIndex] = temp;
        renderPreview();
    }
}

function resetTool() {
    uploadedImages = [];
    document.getElementById('file-input').value = '';
    document.getElementById('workspace').classList.add('hidden');
    document.getElementById('dropzone').classList.remove('hidden');
}

async function generatePDF() {
    if (uploadedImages.length === 0) return;
    
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    for (let i = 0; i < uploadedImages.length; i++) {
        if (i > 0) doc.addPage();
        const imgObj = uploadedImages[i];
        
        const img = new Image();
        img.src = imgObj.src;
        await img.decode(); 

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Set canvas to a high-res A4 proportion to keep text/document details sharp
        const canvasW = 2100;
        const canvasH = 2970;
        canvas.width = canvasW;
        canvas.height = canvasH;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvasW, canvasH);

        const rot = imgObj.rotation;
        const isSideways = (rot === 90 || rot === 270);

        const boundingW = isSideways ? img.height : img.width;
        const boundingH = isSideways ? img.width : img.height;

        const safeW = canvasW * 0.90; 
        const safeH = canvasH * 0.90;

        const scale = Math.min(safeW / boundingW, safeH / boundingH);
        const finalW = img.width * scale;
        const finalH = img.height * scale;

        ctx.save();
        ctx.translate(canvasW / 2, canvasH / 2); 
        ctx.rotate((rot * Math.PI) / 180);       
        ctx.drawImage(img, -finalW / 2, -finalH / 2, finalW, finalH); 
        ctx.restore();

        const finalDataUrl = canvas.toDataURL('image/jpeg', 0.9);
        doc.addImage(finalDataUrl, 'JPEG', 0, 0, pageWidth, pageHeight);
    }

    const name = document.getElementById('file-name-input').value.trim() || 'AC_Tools_Export';
    doc.save(`${name}.pdf`);
}


// ==========================================
// 3. UI COMPONENTS & FAQS
// ==========================================
function toggleFAQ(id) {
    const answer = document.getElementById(`ans-${id}`);
    const icon = document.getElementById(`icon-${id}`);
    if (!answer || !icon) return;

    const isHidden = answer.classList.contains('hidden');

    document.querySelectorAll('[id^="ans-"]').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('[id^="icon-"]').forEach(el => el.classList.remove('rotate-180'));

    if (isHidden) {
        answer.classList.remove('hidden');
        icon.classList.add('rotate-180');
    }
}


// ==========================================
// 4. SUPABASE REVIEWS LOGIC
// ==========================================
function openReviewModal() {
    document.getElementById('reviewModal').classList.replace('hidden', 'flex');
}

function closeReviewModal() {
    document.getElementById('reviewModal').classList.replace('flex', 'hidden');
}

function setRating(n) {
    currentSelectedRating = n;
    const stars = document.querySelectorAll('.star-btn');
    
    stars.forEach((star, index) => {
        if (index < n) {
            star.classList.replace('text-slate-200', 'text-yellow-400');
        } else {
            star.classList.replace('text-yellow-400', 'text-slate-200');
        }
    });
}

async function submitReview(event) {
    const nameInput = document.getElementById('revName');
    const contentInput = document.getElementById('revContent');
    
    if (!nameInput || !contentInput) return; // Safety check
    
    const name = nameInput.value;
    const content = contentInput.value;
    
    const btn = event.currentTarget;
    const btnText = btn.querySelector('span');

    if (!name || !content) return alert("Please fill in both fields!");

    // --- Start Loading State ---
    btn.disabled = true; 
    btn.style.opacity = "0.7";
    if (btnText) btnText.innerText = "PROCESSING...";

    const { error } = await sbClient
        .from('reviews')
        .insert([{ 
            name: name, 
            rating: currentSelectedRating, 
            content: content 
        }]);

    if (error) {
        alert("Error: " + error.message);
        btn.disabled = false;
        btn.style.opacity = "1";
        if (btnText) btnText.innerText = "POST REVIEW";
    } else {
        // --- Success State ---
        if (btnText) btnText.innerText = "DONE!";
        
        setTimeout(() => {
            alert("Review posted successfully!");
            closeReviewModal();
            location.reload(); 
        }, 400); 
    }
}

// ==========================================
// 5. LIVE DATA FETCHING (SUPABASE TO UI)
// ==========================================

async function fetchAndDisplayReviews() {
    const featured = document.getElementById('featured-content');
    const marquee = document.getElementById('marquee-container');

    // Safety check: if these IDs don't exist in HTML, stop the function
    if (!featured || !marquee) return;

    // 1. Fetch the last 10 reviews from your database
    const { data: reviews, error } = await sbClient
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

    if (error) {
        console.error("Database Error:", error.message);
        featured.innerHTML = `<p class="text-red-400 text-xs text-center">Offline: Could not load reviews.</p>`;
        return;
    }

    if (!reviews || reviews.length === 0) {
        featured.innerHTML = `<p class="text-slate-400 text-xs text-center">No reviews yet. Be the first!</p>`;
        return;
    }

    // 2. Update the "Latest Experience" (Featured) Box
    const latest = reviews[0];
    featured.innerHTML = `
        <div onclick="deleteReview('${latest.id}')" class="cursor-pointer group" title="Admin: Click to manage">
            <div class="flex items-center gap-4 mb-6">
                <div class="w-12 h-12 bg-royal-green/10 rounded-full flex items-center justify-center font-bold text-royal-green">
                    ${latest.name.charAt(0).toUpperCase()}
                </div>
                <div>
                    <h4 class="font-bold text-slate-900 text-sm group-hover:text-red-600 transition-colors">${latest.name}</h4>
                    <p class="text-[10px] font-bold text-slate-400 uppercase">Verified User</p>
                </div>
            </div>
            <p class="text-slate-600 font-medium leading-relaxed italic">"${latest.content}"</p>
            <div class="mt-8 flex justify-between items-center border-t border-slate-50 pt-6">
                <div class="flex gap-1 text-royal-green text-sm">${"★".repeat(latest.rating)}</div>
            </div>
        </div>
    `;

    // 3. Update the Marquee Slider
    marquee.innerHTML = ''; // Clear the "Loading..." text
    reviews.forEach(rev => {
        const card = document.createElement('div');
        // whitespace-normal is key here so text wraps inside the card
        card.className = "w-[300px] bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col gap-3 mr-6 flex-shrink-0 cursor-pointer group";
        card.setAttribute('onclick', `deleteReview('${rev.id}')`);
        card.innerHTML = `
            <div class="flex justify-between items-center">
                <span class="text-royal-green text-xs">${"★".repeat(rev.rating)}</span>
                <span class="text-[9px] font-bold text-slate-300 uppercase">RECENT</span>
            </div>
            <p class="text-xs font-semibold text-slate-600 whitespace-normal line-clamp-3">"${rev.content}"</p>
            <span class="text-[10px] font-black text-slate-400 uppercase tracking-tighter">— ${rev.name}</span>
        `;
        marquee.appendChild(card);
    });

    // 4. Double the cards for a seamless infinite loop in the marquee
    const clone = marquee.innerHTML;
    marquee.innerHTML += clone;
}

async function updateLiveStats() {
    // 1. Fetch ALL ratings (only the rating column to keep it fast)
    const { data: allRatings, error } = await sbClient
        .from('reviews')
        .select('rating');

    if (error || !allRatings.length) return;

    const totalReviews = allRatings.length;
    let sum = 0;
    let counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    // 2. Do the math
    allRatings.forEach(rev => {
        sum += rev.rating;
        counts[rev.rating]++;
    });

    const average = (sum / totalReviews).toFixed(1);

    // 3. Update the UI
    document.getElementById('avg-rating-num').innerText = average;
    document.getElementById('avg-stars-display').innerText = "★".repeat(Math.round(average)) + "☆".repeat(5 - Math.round(average));

    // 4. Update the Progress Bars (5 Stars and 4 Stars)
    const pct5 = Math.round((counts[5] / totalReviews) * 100);
    const pct4 = Math.round((counts[4] / totalReviews) * 100);

    document.getElementById('bar-5').style.width = `${pct5}%`;
    document.getElementById('pct-5').innerText = `${pct5}%`;

    document.getElementById('bar-4').style.width = `${pct4}%`;
    document.getElementById('pct-4').innerText = `${pct4}%`;
}

// --- UPDATED EVENT LISTENER ---
// This runs both the UI display and the math calculations on startup
document.addEventListener('DOMContentLoaded', () => {
    fetchAndDisplayReviews();
    updateLiveStats();
});

async function deleteReview(reviewId) {
    const pin = prompt("Enter Master PIN to delete this review:");
    
    // Change '1234' to whatever secret PIN you want
    if (pin === '8953') { 
        const { error } = await sbClient
            .from('reviews')
            .delete()
            .eq('id', reviewId);

        if (error) {
            alert("Error deleting review: " + error.message);
        } else {
            alert("Review deleted successfully.");
            location.reload(); // Refresh to show the updated list
        }
    } else {
        alert("Incorrect PIN. Access denied.");
    }
}