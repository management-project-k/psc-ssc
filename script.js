/** 
 * IMPORTANT: Replace this URL with your deployed Google Apps Script Web App URL 
 */
const API_URL = 'https://script.google.com/macros/s/AKfycbx7YUYBn-FSDZl27H-zcUHkLgh-ju1cRjCv_A1R28kCY6K7nzG76LwWZ4sb_5uONMXRqQ/exec'; 

// State variables
let scheduleData = [];
let isWorkingDay = true; 

// DOM Elements
const currentDateEl = document.getElementById('currentDate');
const dayToggle = document.getElementById('dayToggle');
const toggleLabel = document.getElementById('toggleLabel');
const timelineContainer = document.getElementById('timelineContainer');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const emptyState = document.getElementById('emptyState');
const errorMessage = document.getElementById('errorMessage');
const retryBtn = document.getElementById('retryBtn');

// Set current date
const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);

// Checkbox Local Storage Key Prefix (Tracking resets daily)
const todayKey = new Date().toISOString().split('T')[0];

// Fallback Mock Data for preview/testing if no API_URL is provided
const MOCK_DATA = [
    { DayType: "Working Day", TimeSlot: "06:00 AM - 07:30 AM", Activity: "Read Daily Current Affairs & Editorial", Subject: "General Awareness", EnergyLevel: "Medium", ExamTarget: "All Exams" },
    { DayType: "Working Day", TimeSlot: "08:00 AM - 09:00 AM", Activity: "Commute: Listen to Podcast / Vocab", Subject: "English", EnergyLevel: "Low", ExamTarget: "SSC/IBPS" },
    { DayType: "Working Day", TimeSlot: "09:00 AM - 04:00 PM", Activity: "College Classes & Part-Time Job", Subject: "Other", EnergyLevel: "Medium", ExamTarget: "N/A" },
    { DayType: "Working Day", TimeSlot: "05:30 PM - 07:30 PM", Activity: "Deep Work: Quant / Reasoning Practice", Subject: "Mathematics", EnergyLevel: "High", ExamTarget: "SSC/IBPS" },
    { DayType: "Working Day", TimeSlot: "08:30 PM - 10:30 PM", Activity: "State History & Polity Revisions", Subject: "APPSC Specific", EnergyLevel: "High", ExamTarget: "APPSC" },
    { DayType: "Non-Working Day", TimeSlot: "07:00 AM - 10:00 AM", Activity: "Full Mock Test (Rotation)", Subject: "All Subjects", EnergyLevel: "High", ExamTarget: "Target Exam" },
    { DayType: "Non-Working Day", TimeSlot: "10:30 AM - 12:30 PM", Activity: "Mock Test Analysis & Error Logs", Subject: "Review", EnergyLevel: "Medium", ExamTarget: "All Exams" },
    { DayType: "Non-Working Day", TimeSlot: "02:00 PM - 05:00 PM", Activity: "APPSC Group 1/2 Core Syllabus", Subject: "Economy / Science", EnergyLevel: "High", ExamTarget: "APPSC" },
    { DayType: "Non-Working Day", TimeSlot: "06:00 PM - 08:00 PM", Activity: "Weak Areas Practice (Quant/English)", Subject: "Practice", EnergyLevel: "Medium", ExamTarget: "SSC/IBPS" },
    { DayType: "Non-Working Day", TimeSlot: "09:00 PM - 10:00 PM", Activity: "Weekly Current Affairs Revision", Subject: "General Awareness", EnergyLevel: "Low", ExamTarget: "All Exams" }
];

// Initialize
function init() {
    setupEventListeners();
    fetchData();
}

function setupEventListeners() {
    dayToggle.addEventListener('change', (e) => {
        isWorkingDay = !e.target.checked;
        toggleLabel.textContent = isWorkingDay ? 'Working Day' : 'Non-Working Day';
        renderTimeline();
    });

    retryBtn.addEventListener('click', fetchData);
}

async function fetchData() {
    showLoading();
    
    // If no API URL is provided, use mock data to demonstrate functionality
    if (!API_URL) {
        setTimeout(() => {
            scheduleData = MOCK_DATA;
            renderTimeline();
        }, 1000); // simulate network delay
        return;
    }

    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Network response was not ok');
        
        const json = await response.json();
        
        if (json.status === 'success') {
            scheduleData = json.data;
            renderTimeline();
        } else {
            throw new Error(json.message || 'Error parsing spreadsheet');
        }
    } catch (error) {
        showError(error.message);
    }
}

function getEnergyStyles(energyLevel) {
    const level = (energyLevel || '').toLowerCase();
    if (level.includes('high')) {
        return {
            border: 'border-orange-500',
            bg: 'bg-orange-500/10',
            text: 'text-orange-400',
            dot: 'bg-orange-500',
            shadow: 'shadow-[0_0_15px_rgba(249,115,22,0.15)]'
        };
    } else if (level.includes('low')) {
        return {
            border: 'border-teal-500',
            bg: 'bg-teal-500/10',
            text: 'text-teal-400',
            dot: 'bg-teal-500',
            shadow: 'shadow-[0_0_15px_rgba(20,184,166,0.15)]'
        };
    } else {
        // Medium / Default
        return {
            border: 'border-indigo-500',
            bg: 'bg-indigo-500/10',
            text: 'text-indigo-400',
            dot: 'bg-indigo-500',
            shadow: 'shadow-[0_0_15px_rgba(99,102,241,0.15)]'
        };
    }
}

function renderTimeline() {
    hideLoading();
    timelineContainer.innerHTML = '';
    
    const dayTypeStr = isWorkingDay ? 'Working Day' : 'Non-Working Day';
    
    const filteredData = scheduleData.filter(item => 
        item.DayType && item.DayType.trim().toLowerCase() === dayTypeStr.toLowerCase()
    );

    if (filteredData.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');

    filteredData.forEach((item, index) => {
        const styles = getEnergyStyles(item.EnergyLevel);
        const uniqueId = `task_${todayKey}_${item.TimeSlot.replace(/\s+/g, '')}_${index}`;
        
        // Check local storage for progress
        const isChecked = localStorage.getItem(uniqueId) === 'true';

        const itemHTML = `
            <div class="relative flex items-start fade-in" style="animation-delay: ${index * 0.05}s">
                <!-- Timeline dot & time -->
                <div class="w-16 sm:w-28 flex-shrink-0 flex flex-col items-end pr-4 sm:pr-8 relative z-10">
                    <div class="absolute right-[-5px] sm:right-[-5px] top-1 w-3 h-3 rounded-full ${styles.dot} ring-4 ring-gray-900"></div>
                    <span class="text-xs sm:text-sm font-bold text-gray-300 leading-tight">${item.TimeSlot.split('-')[0].trim()}</span>
                    ${item.TimeSlot.includes('-') ? `<span class="text-[10px] sm:text-xs text-gray-500 mt-1">${item.TimeSlot.split('-')[1].trim()}</span>` : ''}
                </div>
                
                <!-- Card -->
                <div class="flex-grow pl-4 sm:pl-6">
                    <div class="bg-gray-800 rounded-xl p-4 sm:p-5 border-l-4 ${styles.border} border-t border-r border-b border-gray-700 ${styles.shadow} transition-transform hover:scale-[1.01]">
                        
                        <div class="flex justify-between items-start mb-2">
                            <h3 class="text-base sm:text-lg font-bold text-white leading-tight pr-4">${item.Activity}</h3>
                            
                            <!-- Custom Checkbox -->
                            <label class="relative flex items-center cursor-pointer">
                                <input type="checkbox" class="task-checkbox sr-only" id="${uniqueId}" ${isChecked ? 'checked' : ''} onchange="toggleTask('${uniqueId}')">
                                <div class="w-6 h-6 border-2 border-gray-500 rounded flex items-center justify-center transition-colors">
                                    <svg class="w-4 h-4 text-white hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>
                                </div>
                            </label>
                        </div>
                        
                        <div class="flex flex-wrap items-center gap-2 mt-3">
                            <span class="px-2 py-1 bg-gray-700 text-gray-300 text-[10px] sm:text-xs font-semibold rounded-md flex items-center">
                                <svg class="w-3 h-3 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
                                ${item.Subject}
                            </span>
                            
                            <span class="px-2 py-1 ${styles.bg} ${styles.text} text-[10px] sm:text-xs font-semibold rounded-md border border-current opacity-80">
                                ${item.EnergyLevel} Energy
                            </span>

                            ${item.ExamTarget && item.ExamTarget !== 'N/A' ? `
                                <span class="px-2 py-1 bg-electric-500/20 text-electric-400 border border-electric-500/30 text-[10px] sm:text-xs font-bold rounded-md ml-auto">
                                    ${item.ExamTarget}
                                </span>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
        timelineContainer.insertAdjacentHTML('beforeend', itemHTML);
    });
}

// Global function to handle checkbox state
window.toggleTask = function(id) {
    const checkbox = document.getElementById(id);
    localStorage.setItem(id, checkbox.checked);
};

function showLoading() {
    loadingState.classList.remove('hidden');
    errorState.classList.add('hidden');
    timelineContainer.innerHTML = '';
    emptyState.classList.add('hidden');
}

function hideLoading() {
    loadingState.classList.add('hidden');
}

function showError(msg) {
    hideLoading();
    errorState.classList.remove('hidden');
    errorMessage.textContent = msg;
}

// Start
document.addEventListener('DOMContentLoaded', init);