// lib/utils/formatters.ts - International numbering system

export function numberToWords(num: number): string {
    if (num === 0) return "Zero";

    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
    const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

    const convertBelowThousand = (n: number): string => {
        if (n < 10) return ones[n];
        if (n < 20) return teens[n - 10];
        if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + ones[n % 10] : "");
        return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 !== 0 ? " and " + convertBelowThousand(n % 100) : "");
    };

    const toWords = (n: number): string => {
        if (n < 1000) return convertBelowThousand(n);
        
        if (n < 1000000) {
            const thousands = Math.floor(n / 1000);
            const remainder = n % 1000;
            return convertBelowThousand(thousands) + " Thousand" + (remainder !== 0 ? " " + convertBelowThousand(remainder) : "");
        }
        
        if (n < 1000000000) {
            const millions = Math.floor(n / 1000000);
            const remainder = n % 1000000;
            return convertBelowThousand(millions) + " Million" + (remainder !== 0 ? " " + toWords(remainder) : "");
        }
        
        if (n < 1000000000000) {
            const billions = Math.floor(n / 1000000000);
            const remainder = n % 1000000000;
            return convertBelowThousand(billions) + " Billion" + (remainder !== 0 ? " " + toWords(remainder) : "");
        }
        
        return "Number too large for this converter";
    };

    const integerPart = Math.floor(num);
    const decimalPart = Math.round((num - integerPart) * 100);

    let words = toWords(integerPart);
    
    if (decimalPart > 0) {
        words += " and " + convertBelowThousand(decimalPart) + " Paisa";
    }
    
    return words + " Taka Only.";
}