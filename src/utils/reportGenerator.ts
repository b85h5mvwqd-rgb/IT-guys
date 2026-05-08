import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { Tournament, Round, Player } from '../types';
import { calculateStandings } from '../logic';

// Extend jsPDF with autotable types
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

export const exportRoundResultsPDF = (tournament: Tournament, round: Round, t: any) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;

  // 1. Header Section
  doc.setFillColor(31, 41, 55); // Slate 800
  doc.rect(0, 0, pageWidth, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('SwissMate', margin, 18);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(t('reports.officialReport'), margin, 26);

  doc.setFontSize(14);
  doc.text(tournament.name.toUpperCase(), pageWidth - margin, 18, { align: 'right' });
  doc.setFontSize(10);
  doc.text(`${tournament.location} • ${tournament.date}`, pageWidth - margin, 26, { align: 'right' });

  // 2. Round Info
  doc.setDrawColor(229, 231, 235);
  doc.line(margin, 48, pageWidth - margin, 48);

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`${t('tournament.rounds.roundTitle', { number: round.number })} - ${t('reports.roundResults')}`, margin, 58);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text(t('reports.generatedAt', { date: new Date().toLocaleString() }), pageWidth - margin, 58, { align: 'right' });

  // 3. Pairing Table
  const tableData = round.games.map((game, index) => {
    const white = tournament.players.find(p => p.id === game.whiteId);
    const black = tournament.players.find(p => p.id === game.blackId);
    const isBye = game.blackId === 'BYE';
    
    return [
      index + 1,
      `${white?.name || '???'}${white?.rating ? ` (${white.rating})` : ''}`,
      game.result || 'vs',
      isBye ? t('tournament.rounds.bye') : `${black?.name || '???'}${black?.rating ? ` (${black.rating})` : ''}`,
      white?.club || '',
      isBye ? '' : (black?.club || '')
    ];
  });

  doc.autoTable({
    startY: 68,
    head: [[t('reports.board'), t('reports.white'), t('reports.result'), t('reports.black'), 'Club (W)', 'Club (B)']],
    body: tableData,
    theme: 'grid',
    headStyles: { 
      fillColor: [31, 41, 55], 
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 10
    },
    styles: { 
      fontSize: 9,
      cellPadding: 3
    },
    columnStyles: {
      0: { cellWidth: 15, halign: 'center' },
      2: { cellWidth: 25, halign: 'center', fontStyle: 'bold' }
    }
  });

  // 4. Standings Snapshot (Top 5)
  const standings = calculateStandings(tournament.players, tournament.rounds);
  const topStandings = standings.slice(0, 8);
  
  const standingsY = (doc as any).lastAutoTable.finalY + 15;
  if (standingsY < 240) { // Only if there is space on same page
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(t('reports.topStandings'), margin, standingsY);

    const standingsData = topStandings.map((p, index) => [
      index + 1,
      p.name,
      p.score,
      p.buchholz.toFixed(1),
      p.wins
    ]);

    doc.autoTable({
      startY: standingsY + 5,
      head: [['#', t('tournament.standings.player'), t('tournament.standings.score'), t('tournament.standings.bh'), t('tournament.standings.wins')]],
      body: standingsData,
      theme: 'striped',
      headStyles: { fillColor: [100, 100, 100] },
      styles: { fontSize: 8 }
    });
  }

  // 5. Footer
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `SwissMate - Professional Chess Tournament Management - Page ${i} of ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    );
  }

  doc.save(`${tournament.name}-Round-${round.number}-Results.pdf`);
};
