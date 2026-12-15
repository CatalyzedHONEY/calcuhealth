export interface MedicineCatalogItem {
  name: string;
  defaultDosage: string;
  defaultFrequency: string;
  defaultDuration: string;
  defaultInstructions: string;
}

export const COMMON_MEDICINES: MedicineCatalogItem[] = [
  { name: "Tab. Paracetamol 650mg", defaultDosage: "1 tab", defaultFrequency: "SOS (max 3/day)", defaultDuration: "3 days", defaultInstructions: "After food for fever/pain" },
  { name: "Tab. Paracetamol 500mg", defaultDosage: "1 tab", defaultFrequency: "1-0-1", defaultDuration: "3 days", defaultInstructions: "After food" },
  { name: "Tab. Amoxicillin 500mg + Clavulanate 125mg", defaultDosage: "1 tab", defaultFrequency: "1-0-1", defaultDuration: "5 days", defaultInstructions: "After food" },
  { name: "Tab. Azithromycin 500mg", defaultDosage: "1 tab", defaultFrequency: "1-0-0", defaultDuration: "3 days", defaultInstructions: "1 hr before or 2 hrs after food" },
  { name: "Tab. Cefixime 200mg", defaultDosage: "1 tab", defaultFrequency: "1-0-1", defaultDuration: "5 days", defaultInstructions: "After food" },
  { name: "Tab. Ciprofloxacin 500mg", defaultDosage: "1 tab", defaultFrequency: "1-0-1", defaultDuration: "5 days", defaultInstructions: "After food" },
  { name: "Tab. Cetirizine 10mg", defaultDosage: "1 tab", defaultFrequency: "0-0-1", defaultDuration: "5 days", defaultInstructions: "At bedtime" },
  { name: "Tab. Levocetirizine 5mg + Montelukast 10mg", defaultDosage: "1 tab", defaultFrequency: "0-0-1", defaultDuration: "7 days", defaultInstructions: "At bedtime" },
  { name: "Cap. Pantoprazole 40mg + Domperidone 30mg", defaultDosage: "1 cap", defaultFrequency: "1-0-0", defaultDuration: "14 days", defaultInstructions: "30 mins before breakfast" },
  { name: "Tab. Pantoprazole 40mg", defaultDosage: "1 tab", defaultFrequency: "1-0-0", defaultDuration: "14 days", defaultInstructions: "Empty stomach morning" },
  { name: "Cap. Omeprazole 20mg", defaultDosage: "1 cap", defaultFrequency: "1-0-0", defaultDuration: "14 days", defaultInstructions: "Before breakfast" },
  { name: "Syp. Sucralfate + Oxetacaine", defaultDosage: "10 ml", defaultFrequency: "1-0-1", defaultDuration: "7 days", defaultInstructions: "Before meals" },
  { name: "Tab. Aceclofenac 100mg + Paracetamol 325mg", defaultDosage: "1 tab", defaultFrequency: "1-0-1", defaultDuration: "3 days", defaultInstructions: "After food" },
  { name: "Tab. Ibuprofen 400mg", defaultDosage: "1 tab", defaultFrequency: "1-0-1", defaultDuration: "3 days", defaultInstructions: "After food" },
  { name: "Tab. Diclofenac 50mg", defaultDosage: "1 tab", defaultFrequency: "1-0-1", defaultDuration: "3 days", defaultInstructions: "After food" },
  { name: "Tab. Metformin 500mg SR", defaultDosage: "1 tab", defaultFrequency: "1-0-1", defaultDuration: "30 days", defaultInstructions: "After meals" },
  { name: "Tab. Glimepiride 1mg", defaultDosage: "1 tab", defaultFrequency: "1-0-0", defaultDuration: "30 days", defaultInstructions: "Before breakfast" },
  { name: "Tab. Telmisartan 40mg", defaultDosage: "1 tab", defaultFrequency: "1-0-0", defaultDuration: "30 days", defaultInstructions: "Morning after breakfast" },
  { name: "Tab. Amlodipine 5mg", defaultDosage: "1 tab", defaultFrequency: "1-0-0", defaultDuration: "30 days", defaultInstructions: "Morning" },
  { name: "Tab. Atorvastatin 10mg", defaultDosage: "1 tab", defaultFrequency: "0-0-1", defaultDuration: "30 days", defaultInstructions: "At bedtime" },
  { name: "Tab. Aspirin 75mg", defaultDosage: "1 tab", defaultFrequency: "0-1-0", defaultDuration: "30 days", defaultInstructions: "After lunch" },
  { name: "Syp. Ambroxol + Guaifenesin + Terbutaline", defaultDosage: "10 ml", defaultFrequency: "1-1-1", defaultDuration: "5 days", defaultInstructions: "After food" },
  { name: "Syp. Dextromethorphan + Chlorpheniramine", defaultDosage: "10 ml", defaultFrequency: "1-0-1", defaultDuration: "5 days", defaultInstructions: "For dry cough" },
  { name: "Tab. Ondansetron 4mg", defaultDosage: "1 tab", defaultFrequency: "SOS", defaultDuration: "2 days", defaultInstructions: "For nausea/vomiting" },
  { name: "Sachet ORS Powder (WHO Formula)", defaultDosage: "1 sachet", defaultFrequency: "In 1L water", defaultDuration: "2 days", defaultInstructions: "Sip throughout day" },
  { name: "Tab. Metronidazole 400mg", defaultDosage: "1 tab", defaultFrequency: "1-1-1", defaultDuration: "5 days", defaultInstructions: "After food" },
  { name: "Cap. Doxycycline 100mg", defaultDosage: "1 cap", defaultFrequency: "1-0-1", defaultDuration: "5 days", defaultInstructions: "After food with plenty of water" },
  { name: "Tab. Vitamin D3 60,000 IU", defaultDosage: "1 tab", defaultFrequency: "Once weekly", defaultDuration: "8 weeks", defaultInstructions: "After heavy meal" },
  { name: "Tab. B-Complex + Methylcobalamin", defaultDosage: "1 tab", defaultFrequency: "1-0-0", defaultDuration: "30 days", defaultInstructions: "After breakfast" },
  { name: "Oint. Mupirocin 2%", defaultDosage: "Local apply", defaultFrequency: "1-0-1", defaultDuration: "7 days", defaultInstructions: "Clean & apply externally" },
];
