import React from "react";

export default function AlertModal({ message, type = "info", onClose }) {
    if (!message) return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-md transition-opacity">
            <div className="bg-gray-800 border border-purple-500/30 w-full max-w-sm rounded-2xl p-6 shadow-2xl shadow-purple-900/20 transform transition-all scale-100 opacity-100 flex flex-col items-center text-center">

                {/* Icon based on type */}
                <div className="mb-4 text-4xl">
                    {type === "success" && "✅"}
                    {type === "error" && "⚠️"}
                    {type === "info" && "ℹ️"}
                </div>

                <h3 className="text-xl font-bold text-white mb-2">
                    {type === "error" ? "Error" : type === "success" ? "Success" : "Notification"}
                </h3>

                <p className="text-sm text-gray-300 mb-6 w-full break-words">
                    {message}
                </p>

                <button
                    onClick={onClose}
                    className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition-colors w-full"
                >
                    OK
                </button>
            </div>
        </div>
    );
}
