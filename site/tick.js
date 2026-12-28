// Timer for web.js: a worker is not slowed down when the tab is in the background
onmessage = ({ data: [id, ms] }) => setTimeout(postMessage, ms, id);
