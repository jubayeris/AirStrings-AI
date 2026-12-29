export function GestureTutorial() {
  return (
    <div className="panel-card">
      <h2 className="panel-title">Gesture Guide</h2>
      <ol className="tutorial-list">
        <li>Pinch thumb and index finger on both hands.</li>
        <li>Pull hands apart to tune string length and pitch.</li>
        <li>Release pinches to leave the string floating.</li>
        <li>Sweep any fingertip through a string to pluck it.</li>
      </ol>
      <p className="tutorial-hint">
        No webcam? Switch to <strong>Demo Mode</strong> and sweep across the strings
        with your cursor or touch screen.
      </p>
    </div>
  );
}
