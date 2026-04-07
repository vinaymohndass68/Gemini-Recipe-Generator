import React, { useMemo, useState } from 'react';
import { DownloadIcon } from './icons/DownloadIcon';
import LoadingIcon from './LoadingIcon';

interface RecipeCardProps {
  text: string;
  imageUrl: string | null;
}

const SimpleMarkdownRenderer: React.FC<{ markdownContent: string }> = ({ markdownContent }) => {
  const elements = useMemo(() => {
    const lines = markdownContent.split('\n').filter(line => line.trim() !== '');
    const renderedElements: React.ReactElement[] = [];
    let listItems: string[] = [];
    let listType: 'ul' | 'ol' | null = null;

    const renderList = () => {
      if (listItems.length > 0) {
        const ListComponent = listType === 'ol' ? 'ol' : 'ul';
        renderedElements.push(
          <ListComponent key={`list-${renderedElements.length}`} className={`pl-6 my-2 ${ListComponent === 'ol' ? 'list-decimal' : 'list-disc'}`}>
            {listItems.map((item, i) => <li key={i} className="mb-1">{item}</li>)}
          </ListComponent>
        );
        listItems = [];
        listType = null;
      }
    };

    lines.forEach((line, index) => {
      line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

      if (line.startsWith('# ')) {
        renderList();
        renderedElements.push(<h1 key={index} className="text-3xl font-bold text-gray-900 mt-4 mb-3" dangerouslySetInnerHTML={{ __html: line.substring(2) }} />);
      } else if (line.startsWith('## ')) {
        renderList();
        renderedElements.push(<h2 key={index} className="text-2xl font-semibold text-gray-800 mt-5 mb-2" dangerouslySetInnerHTML={{ __html: line.substring(3) }} />);
      } else if (line.startsWith('* ')) {
        if (listType !== 'ul') renderList();
        listType = 'ul';
        listItems.push(line.substring(2));
      } else if (line.match(/^\d+\.\s/)) {
        if (listType !== 'ol') renderList();
        listType = 'ol';
        listItems.push(line.replace(/^\d+\.\s/, ''));
      } else {
        renderList();
        renderedElements.push(<p key={index} className="text-gray-700 leading-relaxed my-2" dangerouslySetInnerHTML={{ __html: line }} />);
      }
    });

    renderList(); // Render any remaining list
    return renderedElements;
  }, [markdownContent]);

  return <>{elements}</>;
};

const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
        img.src = url;
    });
};

const RecipeCard: React.FC<RecipeCardProps> = ({ text, imageUrl }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  
  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);

    try {
        const { jsPDF } = (window as any).jspdf;
        const doc = new jsPDF();
        
        const titleMatch = text.match(/^#\s*(.*)/m);
        const title = titleMatch?.[1].trim() ?? 'Recipe';
        
        const filename = `${title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-')}.pdf`;

        const pageW = doc.internal.pageSize.getWidth();
        const margin = 15;
        const maxWidth = pageW - margin * 2;
        let y = 20;

        const checkPageBreak = (spaceNeeded: number) => {
            if (y + spaceNeeded > doc.internal.pageSize.getHeight() - margin) {
                doc.addPage();
                y = margin;
            }
        };

        // Title
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        const titleLines = doc.splitTextToSize(title, maxWidth);
        doc.text(titleLines, pageW / 2, y, { align: 'center' });
        y += (titleLines.length * 8) + 10;
        
        // Image
        if (imageUrl) {
            try {
                const img = await loadImage(imageUrl);
                const imgRatio = img.width / img.height;
                let imgW = maxWidth;
                let imgH = imgW / imgRatio;
                checkPageBreak(imgH + 10);
                doc.addImage(imageUrl, 'JPEG', margin, y, imgW, imgH);
                y += imgH + 10;
            } catch (e) {
                console.error("Could not add image to PDF:", e);
            }
        }
        
        // Recipe Text
        const recipeContent = text.substring(text.indexOf('\n')).trim();
        const lines = recipeContent.split('\n').filter(line => line.trim());

        for (const line of lines) {
            checkPageBreak(12);

            if (line.startsWith('## ')) {
                y += 6;
                checkPageBreak(10);
                doc.setFontSize(16);
                doc.setFont('helvetica', 'bold');
                doc.text(line.substring(3), margin, y);
                y += 10;
            } else if (line.startsWith('* ')) {
                const itemText = `•  ${line.substring(2)}`;
                doc.setFontSize(11);
                doc.setFont('helvetica', 'normal');
                const splitText = doc.splitTextToSize(itemText.replace(/\*\*/g, ''), maxWidth);
                doc.text(splitText, margin, y);
                y += splitText.length * 5 + 2;
            } else if (line.match(/^\d+\.\s/)) {
                doc.setFontSize(11);
                doc.setFont('helvetica', 'normal');
                const splitText = doc.splitTextToSize(line.replace(/\*\*/g, ''), maxWidth);
                doc.text(splitText, margin, y);
                y += splitText.length * 5 + 2;
            } else {
                doc.setFontSize(11);
                const parts = line.split(/:/);
                if (parts.length > 1 && parts[0].includes('**')) {
                    const label = parts[0].replace(/\*\*/g, '') + ':';
                    const value = parts.slice(1).join(':').trim();
                    
                    doc.setFont('helvetica', 'bold');
                    doc.text(label, margin, y);
                    const labelWidth = doc.getTextWidth(label);
                    
                    doc.setFont('helvetica', 'normal');
                    const valueLines = doc.splitTextToSize(value, maxWidth - labelWidth - 2);
                    doc.text(valueLines, margin + labelWidth + 2, y);
                    y += valueLines.length * 5 + 2;
                } else {
                    doc.setFont('helvetica', 'normal');
                    const splitText = doc.splitTextToSize(line.replace(/\*\*/g, ''), maxWidth);
                    doc.text(splitText, margin, y);
                    y += splitText.length * 5 + 2;
                }
            }
        }

        doc.save(filename);
    } catch(e) {
        console.error("Failed to generate PDF", e);
        alert("Sorry, there was an error creating the PDF.");
    } finally {
        setIsDownloading(false);
    }
  };
  
  return (
    <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border border-gray-100 animate-fade-in">
      {imageUrl && (
        <div className="mb-6 rounded-lg overflow-hidden border border-gray-200">
          <img
            src={imageUrl}
            alt="A delicious generated dish"
            className="w-full h-auto max-h-96 object-cover"
          />
        </div>
      )}
      <SimpleMarkdownRenderer markdownContent={text} />
      <div className="mt-8 pt-6 border-t border-gray-200">
        <button
          onClick={handleDownload}
          disabled={isDownloading}
          className="w-full flex items-center justify-center gap-2 bg-white text-emerald-600 font-semibold py-2 px-4 rounded-lg border-2 border-emerald-600 hover:bg-emerald-50 focus:outline-none focus:ring-4 focus:ring-emerald-500 focus:ring-opacity-50 transition-all duration-300 disabled:bg-gray-200 disabled:text-gray-500 disabled:border-gray-300 disabled:cursor-not-allowed"
          aria-label="Download recipe as PDF"
        >
          {isDownloading ? (
            <>
              <LoadingIcon className="text-emerald-600" />
              <span>Creating PDF...</span>
            </>
          ) : (
            <>
              <DownloadIcon />
              <span>Download PDF</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default RecipeCard;