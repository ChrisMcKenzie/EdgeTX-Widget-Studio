interface Props {
  open: boolean
  onClose: () => void
}

export function HelpModal({ open, onClose }: Props) {
  if (!open) return null
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="help-title">Using EdgeTX Widget Studio</h2>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="modal-body">
          <h3>What this app does</h3>
          <p>
            Design color-screen EdgeTX widgets visually, preview them with <strong>simulated</strong>{' '}
            telemetry, and export a ZIP you copy to the radio SD card.
          </p>
          <p>
            It does <strong>not</strong> connect to your radio or ELRS module. Real telemetry only
            runs after you install the generated Lua on EdgeTX.
          </p>

          <h3>Install on the radio</h3>
          <ol>
            <li>Download the ZIP and extract it.</li>
            <li>
              Copy <code>WIDGETS/&lt;Folder&gt;/</code> to the <strong>root</strong> of the SD card
              (next to <code>SCRIPTS</code>, not inside it).
            </li>
            <li>On the radio: Screen Settings → add widget → pick your display name.</li>
            <li>Model → Telemetry → Discover sensors so names like RQly / RxBt exist.</li>
          </ol>

          <h3>ELRS sensor names</h3>
          <p>
            ExpressLRS typically exposes sensors such as <code>1RSS</code>, <code>2RSS</code>,{' '}
            <code>RQly</code>, <code>RSNR</code>, <code>RFMD</code>, and <code>TPWR</code>. Exact
            names can vary by ELRS / EdgeTX version — use Discover Sensors and match the custom
            source field if needed.
          </p>

          <h3>Custom Lua</h3>
          <p>
            Add a <strong>Custom Lua</strong> module when you need special sensors, CRSF helpers, or
            drawing the visual modules do not cover. The studio prompts you for code when you add
            the module; you can reopen the editor from the inspector.
          </p>
          <p>
            List extra telemetry sources so they are cached in <code>create</code>, then use{' '}
            <code>val(&quot;Name&quot;)</code> in refresh code. Preview shows a placeholder — verify
            on the radio after export.
          </p>

          <h3>Limits</h3>
          <ul>
            <li>Widget folder name ≤ 8 characters (letters/digits).</li>
            <li>Display name ≤ 10 characters.</li>
            <li>Color LCD radios, EdgeTX 2.10+ recommended.</li>
            <li>Custom Lua is not sandboxed — only paste code you trust.</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
