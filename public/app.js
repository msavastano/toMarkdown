document.addEventListener('DOMContentLoaded', () => {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const selectedFileDiv = document.getElementById('selected-file');
  const fileNameSpan = document.getElementById('file-name');
  const cancelBtn = document.getElementById('cancel-btn');
  const convertBtn = document.getElementById('convert-btn');
  const terminal = document.getElementById('logs-terminal');
  const downloadContainer = document.getElementById('download-container');
  const downloadLink = document.getElementById('download-link');

  let currentFile = null;
  let eventSource = null;

  // --- Drag and Drop Handling ---
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
    document.body.addEventListener(eventName, preventDefaults, false);
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
  });

  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    if (dt.files && dt.files.length > 0) {
      handleFiles(dt.files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files[0]);
    }
  });

  cancelBtn.addEventListener('click', resetUI);

  convertBtn.addEventListener('click', async () => {
    if (!currentFile) return;
    
    // Reset UI for processing
    terminal.innerHTML = '';
    downloadContainer.classList.add('hidden');
    convertBtn.disabled = true;
    convertBtn.textContent = 'Processing...';
    cancelBtn.style.display = 'none'; // Prevent cancel during processing

    appendLog('INFO', `Starting upload: ${currentFile.name}`);

    // Connect to SSE for logs
    connectSSE();

    const formData = new FormData();
    formData.append('file', currentFile);

    try {
      const response = await fetch('/api/convert', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || response.statusText);
      }

      // Check content-disposition to extract filename if possible
      const contentDisposition = response.headers.get('content-disposition');
      let filename = 'output.md';
      if (contentDisposition && contentDisposition.includes('filename="')) {
        const match = contentDisposition.match(/filename="([^"]+)"/);
        if (match) filename = match[1];
      }

      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      
      downloadLink.href = objectUrl;
      downloadLink.download = filename;
      downloadContainer.classList.remove('hidden');

      appendLog('INFO', 'Conversion finished successfully! Ready to download.');
    } catch (err) {
      appendLog('ERROR', err.message);
    } finally {
      convertBtn.textContent = 'Start Processing';
      convertBtn.disabled = false;
      cancelBtn.style.display = 'inline-block';
      closeSSE();
    }
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  function handleFiles(file) {
    currentFile = file;
    fileNameSpan.textContent = file.name;
    
    dropZone.classList.add('hidden');
    selectedFileDiv.classList.remove('hidden');
    convertBtn.disabled = false;
    downloadContainer.classList.add('hidden');
    
    terminal.innerHTML = '';
    appendLog('INFO', `Selected file: ${file.name}`);
  }

  function resetUI() {
    currentFile = null;
    fileInput.value = '';
    
    dropZone.classList.remove('hidden');
    selectedFileDiv.classList.add('hidden');
    convertBtn.disabled = true;
    downloadContainer.classList.add('hidden');
    
    terminal.innerHTML = '<div class="log-line">Waiting for file...</div>';
  }

  function appendLog(level, message) {
    const div = document.createElement('div');
    div.className = `log-line log-level-${level}`;
    const time = new Date().toLocaleTimeString();
    div.textContent = `[${time}] [${level}] ${message}`;
    terminal.appendChild(div);
    terminal.scrollTop = terminal.scrollHeight;
  }

  function connectSSE() {
    if (eventSource) {
      eventSource.close();
    }
    
    eventSource = new EventSource('/api/logs');
    
    eventSource.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.level && data.message) {
          appendLog(data.level, data.message);
        }
      } catch (err) {
        // Ignored
      }
    };
    
    eventSource.onerror = () => {
      // It's normal for SSE to try reconnecting or fail silently. 
      // We will close it manually in finally block.
    };
  }

  function closeSSE() {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  }
});
