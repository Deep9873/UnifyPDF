export async function getPdfJs() {
    if (typeof window === "undefined") return null;

    let pdfjsLib = (window as any).pdfjsLib;
    if (!pdfjsLib) {
        const script = document.createElement("script");
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
        script.async = true;
        document.head.appendChild(script);
        await new Promise((resolve) => {
            script.onload = resolve;
        });
        pdfjsLib = (window as any).pdfjsLib;
    }

    if (pdfjsLib && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
    }

    return pdfjsLib;
}
