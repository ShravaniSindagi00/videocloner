export default function EditorContent({ value, onChange }) {
    return (
        <div style={{
            padding: '2rem',
            overflowY: 'auto',
            flex: 1,
            paddingBottom: '10rem'
        }} className="custom-scrollbar">
            {/* Added paddingBottom to ensure text isn't hidden behind the floating toolbar */}
            <textarea
                value={value}
                onChange={onChange}
                style={{
                    width: '100%',
                    height: '100%',
                    backgroundColor: 'transparent',
                    border: 'none',
                    outline: 'none',
                    resize: 'none',
                    color: '#1f2937',
                    fontSize: '0.875rem',
                    lineHeight: '1.625',
                    fontFamily: 'monospace'
                }}
                spellCheck="false"
                placeholder="Start writing..."
            />
            <style jsx>{`
                ::placeholder {
                    color: #9ca3af;
                }
            `}</style>
        </div>
    );
}
