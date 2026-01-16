/**
 * PDF Unlocker - Frontend Script
 * Handles file upload, API communication, and PDF download
 */

// Configuration
const API_BASE_URL = 'http://localhost:8000';
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

// DOM Elements
const disclaimerModal = document.getElementById('disclaimer-modal');
const acceptBtn = document.getElementById('accept-btn');
const declineBtn = document.getElementById('decline-btn');
const app = document.getElementById('app');
const unlockForm = document.getElementById('unlock-form');
const dropZone = document.getElementById('drop-zone');
const pdfInput = document.getElementById('pdf-input');
const browseBtn = document.getElementById('browse-btn');
const fileDisplay = document.getElementById('file-display');
const fileName = document.getElementById('file-name');
const fileSize = document.getElementById('file-size');
const removeFileBtn = document.getElementById('remove-file');
const passwordInput = document.getElementById('password-input');
const togglePassword = document.getElementById('toggle-password');
const submitBtn = document.getElementById('submit-btn');
const btnText = submitBtn.querySelector('.btn-text');
const btnLoader = submitBtn.querySelector('.btn-loader');
const errorMessage = document.getElementById('error-message');
const errorText = document.getElementById('error-text');
const successMessage = document.getElementById('success-message');
const downloadLink = document.getElementById('download-link');

// State
let selectedFile = null;

/**
 * Initialize the application
 */
function init() {
    // Check if user has already accepted disclaimer
    if (localStorage.getItem('disclaimerAccepted')) {
        showApp();
    }

    setupEventListeners();
}

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    // Disclaimer Modal
    acceptBtn.addEventListener('click', handleAcceptDisclaimer);
    declineBtn.addEventListener('click', handleDeclineDisclaimer);

    // File Upload
    browseBtn.addEventListener('click', () => pdfInput.click());
    pdfInput.addEventListener('change', handleFileSelect);
    removeFileBtn.addEventListener('click', removeFile);

    // Drag and Drop
    dropZone.addEventListener('dragover', handleDragOver);
    dropZone.addEventListener('dragleave', handleDragLeave);
    dropZone.addEventListener('drop', handleDrop);
    dropZone.addEventListener('click', (e) => {
        if (e.target === dropZone || e.target.classList.contains('upload-icon') ||
            e.target.classList.contains('upload-text') || e.target.classList.contains('upload-subtext')) {
            pdfInput.click();
        }
    });

    // Password Toggle
    togglePassword.addEventListener('click', togglePasswordVisibility);

    // Form Submit
    unlockForm.addEventListener('submit', handleFormSubmit);

    // Enable/Disable submit button
    passwordInput.addEventListener('input', updateSubmitButton);
}

/**
 * Handle disclaimer acceptance
 */
function handleAcceptDisclaimer() {
    localStorage.setItem('disclaimerAccepted', 'true');
    showApp();
}

/**
 * Handle disclaimer decline
 */
function handleDeclineDisclaimer() {
    window.location.href = 'about:blank';
}

/**
 * Show the main application
 */
function showApp() {
    disclaimerModal.classList.add('hidden');
    app.classList.remove('hidden');
}

/**
 * Handle file selection from input
 */
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        validateAndSetFile(file);
    }
}

/**
 * Handle drag over event
 */
function handleDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    dropZone.classList.add('drag-over');
}

/**
 * Handle drag leave event
 */
function handleDragLeave(event) {
    event.preventDefault();
    event.stopPropagation();
    dropZone.classList.remove('drag-over');
}

/**
 * Handle file drop
 */
function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    dropZone.classList.remove('drag-over');

    const file = event.dataTransfer.files[0];
    if (file) {
        validateAndSetFile(file);
    }
}

/**
 * Validate and set the selected file
 */
function validateAndSetFile(file) {
    // Reset messages
    hideMessages();

    // Validate file type
    if (!file.name.toLowerCase().endsWith('.pdf')) {
        showError('Please select a valid PDF file.');
        return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
        showError(`File too large. Maximum size is ${formatFileSize(MAX_FILE_SIZE)}.`);
        return;
    }

    // Set the file
    selectedFile = file;

    // Update UI
    fileName.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size);
    dropZone.classList.add('hidden');
    fileDisplay.classList.remove('hidden');

    updateSubmitButton();
}

/**
 * Remove the selected file
 */
function removeFile() {
    selectedFile = null;
    pdfInput.value = '';
    dropZone.classList.remove('hidden');
    fileDisplay.classList.add('hidden');
    hideMessages();
    updateSubmitButton();
}

/**
 * Toggle password visibility
 */
function togglePasswordVisibility() {
    const type = passwordInput.type === 'password' ? 'text' : 'password';
    passwordInput.type = type;
    togglePassword.textContent = type === 'password' ? '👁️' : '🙈';
}

/**
 * Update submit button state
 */
function updateSubmitButton() {
    submitBtn.disabled = !(selectedFile && passwordInput.value.trim());
}

/**
 * Handle form submission
 */
async function handleFormSubmit(event) {
    event.preventDefault();

    if (!selectedFile || !passwordInput.value.trim()) {
        return;
    }

    // Reset messages
    hideMessages();

    // Show loading state
    setLoadingState(true);

    try {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('password', passwordInput.value);

        const response = await fetch(`${API_BASE_URL}/api/unlock`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to unlock PDF');
        }

        // Get the raw array buffer (more reliable than blob)
        const arrayBuffer = await response.arrayBuffer();

        // Create blob with explicit PDF type
        const blob = new Blob([arrayBuffer], { type: 'application/pdf' });

        // Generate filename
        const originalName = selectedFile.name.replace(/\.pdf$/i, '');
        const downloadFilename = `${originalName}_unlocked.pdf`;

        // Create URL for preview and download
        const downloadUrl = URL.createObjectURL(blob);

        // Set up Preview
        const pdfPreview = document.getElementById('pdf-preview');
        pdfPreview.src = downloadUrl;

        // Set up Open in New Tab link
        document.getElementById('preview-link').href = downloadUrl;

        // Set up the visible download button
        downloadLink.href = downloadUrl;
        downloadLink.download = downloadFilename;

        // Show success message with preview
        showSuccess();

    } catch (error) {
        console.error('Error:', error);
        showError(error.message || 'An error occurred while processing your PDF.');
    } finally {
        setLoadingState(false);
    }
}

/**
 * Set loading state on the submit button
 */
function setLoadingState(loading) {
    submitBtn.disabled = loading;
    btnText.classList.toggle('hidden', loading);
    btnLoader.classList.toggle('hidden', !loading);
}

/**
 * Show error message
 */
function showError(message) {
    errorText.textContent = message;
    errorMessage.classList.remove('hidden');
    successMessage.classList.add('hidden');
}

/**
 * Show success message
 */
function showSuccess() {
    successMessage.classList.remove('hidden');
    errorMessage.classList.add('hidden');

    // Hide the form
    unlockForm.classList.add('hidden');
}

/**
 * Hide all messages and reset form visibility
 */
function hideMessages() {
    errorMessage.classList.add('hidden');
    successMessage.classList.add('hidden');
    unlockForm.classList.remove('hidden');
}

/**
 * Format file size to human readable string
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', init);
