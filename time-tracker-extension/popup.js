function formatDuration(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${hours}h ${minutes}m ${seconds}s`;
}

function classify(domain) {
  const productive = [
    "leetcode.com",
    "github.com",
    "stackoverflow.com",
    "linkedin.com",
    "wikipedia.org",
    "geeksforgeeks.org",
    "chatgpt.com"
  ];

  const unproductive = [
    "youtube.com",
    "facebook.com",
    "instagram.com",
    "reddit.com",
    "netflix.com"
  ];

  if (unproductive.some(site => domain.includes(site))) return "Unproductive";
  if (productive.some(site => domain.includes(site))) return "Productive";
  return "Neutral";
}

function generateReport(timeData) {
  const reportDiv = document.getElementById("report");
  reportDiv.innerHTML = "";

  if (!timeData || Object.keys(timeData).length === 0) {
    reportDiv.textContent = "No data tracked yet.";
    return;
  }

  let total = { Productive: 0, Unproductive: 0, Neutral: 0 };

  for (const [domain, time] of Object.entries(timeData)) {
    const type = classify(domain);
    total[type] += time;

    const div = document.createElement("div");
    div.textContent = `${domain} - ${formatDuration(time)} - ${type}`;
    reportDiv.appendChild(div);
  }

  const summary = document.createElement("div");
  summary.innerHTML = `
    <strong>Summary:</strong><br/>
    ✅ Productive: ${formatDuration(total.Productive)}<br/>
    ❌ Unproductive: ${formatDuration(total.Unproductive)}<br/>
    ⚪ Neutral: ${formatDuration(total.Neutral)}
  `;
  summary.style.marginTop = "20px";
  summary.style.padding = "10px";
  summary.style.backgroundColor = "rgba(0, 0, 0, 0.2)";
  summary.style.color = "white";
  summary.style.borderRadius = "10px";
  reportDiv.prepend(summary);
}

document.getElementById("refreshBtn").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "getTimeData" }, (response) => {
    if (chrome.runtime.lastError) {
      document.getElementById("devModeWarning").style.display = "block";
      return;
    }
    generateReport(response);
  });
});

document.getElementById("clearBtn").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "clearTimeData" }, () => {
    generateReport({});
  });
});

// Auto-load report on open
chrome.runtime.sendMessage({ type: "getTimeData" }, (response) => {
  if (chrome.runtime.lastError) {
    document.getElementById("devModeWarning").style.display = "block";
    return;
  }
  generateReport(response);
});
