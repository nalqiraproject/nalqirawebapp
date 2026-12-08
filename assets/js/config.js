

// Tempelkan konstanta/konfigurasi lain dari Config.html di bawah ini (tanpa tag <script>)
  const NalqiraConfig = {
    DEBUG_MODE: true,
    ASSET_VERSION: '1', // Naikkan angka ini setiap kali Anda replace file di Supabase
    SUPABASE_URL: 'https://qurytdangfjxkpmwosaa.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_w0avoeO3pKWrySaotBpNyQ_yLGhCn4f',
    STORAGE_BASE: 'https://qurytdangfjxkpmwosaa.supabase.co/storage/v1/object/public/Nalqira%20assets',
    LOGO_FILE: '/logo.webp',
    SYSTEM_AUDIO_FOLDER: '/Audio/', // Lokasi opening.mp3, pertanyaan.mp3, Correct.mp3, Wrong.mp3

    // Definisi Kategori & Subfolder Masing-Masing
    CATEGORIES: {
      satwa:     { title: 'Dunia Satwa',     icon: '🦁', folder: '/satwa' },
      buah:      { title: 'Dunia Buah',      icon: '🍎', folder: '/buah' },
      kendaraan: { title: 'Dunia Kendaraan', icon: '🚗', folder: '/kendaraan' },
      benda:     { title: 'Dunia Benda',     icon: '🧸', folder: '/benda' }
    }
  };

  function showDebugAlert(text) {
    if (!NalqiraConfig.DEBUG_MODE) return;
    let box = document.getElementById('debug-console-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'debug-console-box';
      box.style.cssText = 'position:fixed; bottom:10px; left:10px; right:10px; background:#991b1b; color:#fef2f2; padding:12px; border-radius:12px; font-family:monospace; font-size:12px; z-index:99999; border:2px solid #f87171; max-height:140px; overflow-y:auto;';
      document.body.appendChild(box);
    }
    const line = document.createElement('div');
    line.textContent = '⚠ ' + text;
    box.appendChild(line);
  }

  window.onerror = function(message, source, lineno) {
    showDebugAlert('Error: ' + message + ' (Baris: ' + lineno + ')');
    return false;
  };

  window.addEventListener('unhandledrejection', function(event) {
    showDebugAlert('Fetch Error: ' + (event.reason ? event.reason.message || event.reason : 'Unknown'));
  });
