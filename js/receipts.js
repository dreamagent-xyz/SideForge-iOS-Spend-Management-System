/**
 * SideForge - Offline Invoice & Receipt Management
 * Image optimization, camera capture, offline storage, and zoomable preview
 */

class ReceiptManager {
    constructor() {
        this.currentPreviewReceipt = null;
        this.zoomScale = 1;
        this.panX = 0;
        this.panY = 0;
    }

    /**
     * Process an uploaded file or camera capture
     * Automatically compresses images to optimize offline IndexedDB storage
     */
    async processFile(file) {
        if (!file) return null;

        // Check if PDF
        if (file.type === 'application/pdf') {
            const base64 = await this.fileToBase64(file);
            return {
                id: 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
                fileName: file.name || 'Invoice.pdf',
                mimeType: file.type,
                fileData: base64,
                sizeBytes: file.size,
                timestamp: new Date().toISOString()
            };
        }

        // Process image with client-side canvas compression
        const compressedBase64 = await this.compressImage(file, 1400, 0.85);
        return {
            id: 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
            fileName: file.name || 'Receipt.jpg',
            mimeType: 'image/jpeg',
            fileData: compressedBase64,
            sizeBytes: Math.round((compressedBase64.length * 3) / 4),
            timestamp: new Date().toISOString()
        };
    }

    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    compressImage(file, maxDimension = 1400, quality = 0.85) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > maxDimension) {
                        height = Math.round((height * maxDimension) / width);
                        width = maxDimension;
                    }
                } else {
                    if (height > maxDimension) {
                        width = Math.round((width * maxDimension) / height);
                        height = maxDimension;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                // Fill white background (useful for transparent PNGs converted to JPEG)
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);

                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                resolve(dataUrl);
            };
            img.onerror = reject;

            const reader = new FileReader();
            reader.onload = (e) => {
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    /**
     * Open full-screen receipt preview modal
     */
    async openPreview(receiptId) {
        const receipt = await window.db.getReceipt(receiptId);
        if (!receipt) {
            if (window.app && window.app.showToast) {
                window.app.showToast('Receipt not found', '#EF4444');
            }
            return;
        }

        this.currentPreviewReceipt = receipt;
        this.zoomScale = 1;
        this.panX = 0;
        this.panY = 0;

        const modal = document.getElementById('receiptPreviewModal');
        const container = document.getElementById('receiptPreviewContainer');
        const metaTitle = document.getElementById('receiptPreviewTitle');
        const metaSubtitle = document.getElementById('receiptPreviewSubtitle');

        metaTitle.textContent = receipt.fileName || 'Attached Invoice';
        const formattedDate = new Date(receipt.timestamp).toLocaleString();
        const sizeKb = Math.round(receipt.sizeBytes / 1024);
        metaSubtitle.textContent = `${formattedDate} • ${sizeKb} KB`;

        container.innerHTML = '';

        if (receipt.mimeType === 'application/pdf') {
            const iframe = document.createElement('iframe');
            iframe.src = receipt.fileData;
            iframe.className = 'w-full h-full border-0 rounded-xl';
            container.appendChild(iframe);
        } else {
            const img = document.createElement('img');
            img.id = 'previewReceiptImg';
            img.src = receipt.fileData;
            img.className = 'max-w-full max-h-[70vh] object-contain rounded-xl transition-transform duration-100';
            img.style.transform = `scale(${this.zoomScale}) translate(${this.panX}px, ${this.panY}px)`;
            
            // Double tap to zoom
            let lastTap = 0;
            img.addEventListener('touchend', (e) => {
                const currentTime = new Date().getTime();
                const tapLength = currentTime - lastTap;
                if (tapLength < 300 && tapLength > 0) {
                    this.toggleZoom(img);
                    e.preventDefault();
                }
                lastTap = currentTime;
            });

            container.appendChild(img);
        }

        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    toggleZoom(imgElement) {
        const img = imgElement || document.getElementById('previewReceiptImg');
        if (!img) return;

        if (this.zoomScale === 1) {
            this.zoomScale = 2.2;
        } else {
            this.zoomScale = 1;
            this.panX = 0;
            this.panY = 0;
        }
        img.style.transform = `scale(${this.zoomScale}) translate(${this.panX}px, ${this.panY}px)`;
    }

    zoomIn() {
        const img = document.getElementById('previewReceiptImg');
        if (!img) return;
        this.zoomScale = Math.min(this.zoomScale + 0.4, 4);
        img.style.transform = `scale(${this.zoomScale}) translate(${this.panX}px, ${this.panY}px)`;
    }

    zoomOut() {
        const img = document.getElementById('previewReceiptImg');
        if (!img) return;
        this.zoomScale = Math.max(this.zoomScale - 0.4, 1);
        if (this.zoomScale === 1) {
            this.panX = 0;
            this.panY = 0;
        }
        img.style.transform = `scale(${this.zoomScale}) translate(${this.panX}px, ${this.panY}px)`;
    }

    closePreview() {
        const modal = document.getElementById('receiptPreviewModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        this.currentPreviewReceipt = null;
    }

    downloadCurrentReceipt() {
        if (!this.currentPreviewReceipt) return;
        const link = document.createElement('a');
        link.href = this.currentPreviewReceipt.fileData;
        link.download = this.currentPreviewReceipt.fileName || 'Invoice';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

window.receipts = new ReceiptManager();
