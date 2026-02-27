"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, RotateCcw, Home } from "lucide-react";
import Link from "next/link";

interface Props {
    children?: ReactNode;
}

interface State {
    hasError: boolean;
    error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
    };

    public static getDerivedStateFromError(error: Error): State {
        // Update state so the next render will show the fallback UI.
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
                    <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 p-8 shadow-soft text-center space-y-6">
                        <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto">
                            <AlertCircle className="w-8 h-8 text-red-500" />
                        </div>

                        <div className="space-y-2">
                            <h1 className="text-xl font-bold text-gray-900 uppercase tracking-tight">Something went wrong</h1>
                            <p className="text-sm text-gray-500 leading-relaxed font-medium">
                                We encountered an unexpected error. Don't worry, your files are safe.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-4">
                            <button
                                onClick={() => window.location.reload()}
                                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-gray-200 text-xs font-black uppercase text-gray-600 hover:bg-gray-50 transition-all"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Retry Page
                            </button>
                            <Link
                                href="/"
                                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-brand-primary text-white text-xs font-black uppercase hover:shadow-lg hover:shadow-brand-primary/20 transition-all"
                                onClick={() => this.setState({ hasError: false })}
                            >
                                <Home className="w-3.5 h-3.5" />
                                Go Home
                            </Link>
                        </div>

                        {process.env.NODE_ENV === "development" && this.state.error && (
                            <div className="mt-8 p-4 bg-gray-900 rounded-xl text-left overflow-auto max-h-40">
                                <p className="text-[10px] font-mono text-red-400 leading-tight">
                                    {this.state.error.stack}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
