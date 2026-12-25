import type { ConfidenceLevel, Language } from '../types/graph';

export function formatConfidence(level: ConfidenceLevel | undefined, lang: Language): string {
  const lvl = level || 'Medium';
  if (lang === 'ka') {
    if (lvl === 'High') return 'მაღალი';
    if (lvl === 'Low') return 'დაბალი';
    return 'საშუალო';
  }
  return lvl;
}

export const TRANSLATIONS: Record<
  Language,
  {
    brand: string;
    nav: {
      canvas: string;
      timeline: string;
      matrix: string;
      templates: string;
      export: string;
    };
    newGraph: string;
    auth: {
      usersAdmin: string;
      changePassword: string;
      logout: string;
      roleAdmin: string;
      roleAnalyst: string;
    };
    caseManager: {
      label: string;
      newCase: string;
      newCasePlaceholder: string;
      rename: string;
      duplicate: string;
      delete: string;
      confirmDelete: string;
      cancel: string;
      save: string;
      savedCount: string;
      cannotDeleteLast: string;
    };
    commandBar: {
      casePlaceholder: string;
      addEntity: string;
      pasteText: string;
      generateReport: string;
      opsecChecklist: string;
      exportJson: string;
      importJson: string;
      clearGraph: string;
      clearConfirm: string;
      confirmClear: string;
      cancel: string;
      importError: string;
      importedTitle: string;
    };
    palette: {
      title: string;
      quickEntities: string;
      subCatalog: string;
      searchIcons: string;
      addNote: string;
      addGroup: string;
      projects: string;
      createProject: string;
      duplicate: string;
      delete: string;
      language: string;
      theme: string;
      light: string;
      dark: string;
    };
    toolbar: {
      connect: string;
      cancelConnect: string;
      undo: string;
      redo: string;
      layoutRadial: string;
      layoutTree: string;
      layoutGrid: string;
      fitView: string;
      resetView: string;
      snapGrid: string;
      searchCanvas: string;
      alignLeft: string;
      alignTop: string;
      duplicateSelected: string;
      deleteSelected: string;
      nodesCount: string;
      edgesCount: string;
      selectedCount: string;
      connectPrompt: string;
      highlightKeyNodes: string;
      redactedMode: string;
      redactedActive: string;
    };
    contextMenu: {
      runPivot: string;
      generateDorks: string;
      duplicate: string;
      addConnected: string;
      delete: string;
    };
    inspector: {
      nodeSettings: string;
      edgeSettings: string;
      graphBrief: string;
      entityType: string;
      confidence: string;
      verificationStatus: string;
      unverified: string;
      verified: string;
      markVerified: string;
      aiFlagHint: string;
      timestamp: string;
      refreshTimestamp: string;
      aiTransforms: string;
      runPivot: string;
      runningPivot: string;
      generateDorks: string;
      exposureHints: string;
      runningHints: string;
      label: string;
      subtitle: string;
      shape: string;
      shapes: {
        card: string;
        circle: string;
        diamond: string;
        note: string;
        group: string;
      };
      color: string;
      icon: string;
      changeIcon: string;
      properties: string;
      addProperty: string;
      propKey: string;
      propValue: string;
      richNotes: string;
      imageLabel: string;
      uploadImage: string;
      removeImage: string;
      urlLabel: string;
      connections: string;
      deleteNode: string;
      deleteEdge: string;
      relationLabel: string;
      direction: string;
      directions: {
        directed: string;
        bidirectional: string;
        undirected: string;
      };
      lineStyle: string;
      styles: {
        solid: string;
        dashed: string;
        dotted: string;
      };
      curveStyle: string;
      curves: {
        bezier: string;
        straight: string;
        step: string;
      };
      thickness: string;
      graphTitle: string;
      graphDesc: string;
      caseNarrative: string;
      dimensions: string;
      lockPos: string;
    };
    matrix: {
      title: string;
      subtitle: string;
      nodesTab: string;
      edgesTab: string;
      searchPlaceholder: string;
      addNodeRow: string;
      colLabel: string;
      colSubtitle: string;
      colShape: string;
      colColor: string;
      colProps: string;
      colActions: string;
      colSource: string;
      colRelation: string;
      colTarget: string;
      colStyle: string;
      openInCanvas: string;
      exportCsvEntities: string;
      exportCsvEdges: string;
    };
    timeline: {
      title: string;
      subtitle: string;
      statDated: string;
      statSpan: string;
      statUndated: string;
      statLinks: string;
      searchPlaceholder: string;
      allTypes: string;
      sortAsc: string;
      sortDesc: string;
      axisTitle: string;
      focusCanvas: string;
      editDate: string;
      clearDate: string;
      sourceLink: string;
      connectionsLabel: string;
      emptyDated: string;
      emptyFiltered: string;
      undatedTitle: string;
      undatedDesc: string;
      assignNow: string;
      assignDate: string;
      addEntityBtn: string;
      detectedNote: string;
      detectedAttr: string;
    };
    templates: {
      title: string;
      subtitle: string;
      useTemplate: string;
      nodesLabel: string;
      edgesLabel: string;
    };
    exportCenter: {
      title: string;
      subtitle: string;
      exportCsv: string;
      exportCsvDesc: string;
      exportCsvAll: string;
      exportCsvEntities: string;
      exportCsvConnections: string;
      exportPng: string;
      exportPngDesc: string;
      exportSvg: string;
      exportSvgDesc: string;
      exportJson: string;
      exportJsonDesc: string;
      exportGraphml: string;
      exportGraphmlDesc: string;
      exportMd: string;
      exportMdDesc: string;
      importTitle: string;
      importDesc: string;
      importBtn: string;
      importSuccess: string;
      importError: string;
    };
  }
> = {
  en: {
    brand: 'Kvali...Graph',
    nav: {
      canvas: 'Graph View',
      timeline: 'Timeline View',
      matrix: 'Data Matrix',
      templates: 'Case Templates',
      export: 'Export & Import',
    },
    newGraph: '+ Add Entity',
    auth: {
      usersAdmin: 'Users / Admin',
      changePassword: 'Change Password',
      logout: 'Logout',
      roleAdmin: 'Admin',
      roleAnalyst: 'Analyst',
    },
    caseManager: {
      label: 'Cases',
      newCase: 'New Case',
      newCasePlaceholder: 'New investigation name...',
      rename: 'Rename',
      duplicate: 'Duplicate',
      delete: 'Delete',
      confirmDelete: 'Confirm',
      cancel: 'Cancel',
      save: 'Save',
      savedCount: 'cases',
      cannotDeleteLast: 'At least one case is required',
    },
    commandBar: {
      casePlaceholder: 'Investigation Case Name...',
      addEntity: '+ Add Entity',
      pasteText: 'Paste Text (Extract)',
      generateReport: 'Generate Intel Report',
      opsecChecklist: 'OPSEC Checklist',
      exportJson: 'Export JSON',
      importJson: 'Import JSON',
      clearGraph: 'Clear Graph',
      clearConfirm: 'Clear all nodes and edges from this investigation graph?',
      confirmClear: 'Confirm Clear',
      cancel: 'Cancel',
      importError: 'Invalid JSON case file.',
      importedTitle: 'Imported Case',
    },
    palette: {
      title: 'Entity Palette',
      quickEntities: 'OSINT Entity Types',
      subCatalog: 'Extended Icon Library',
      searchIcons: 'Search icons & entities...',
      addNote: 'Evidence Note',
      addGroup: 'Cluster Group',
      projects: 'Cases',
      createProject: 'New Case',
      duplicate: 'Duplicate',
      delete: 'Delete',
      language: 'Language',
      theme: 'Theme',
      light: 'Light',
      dark: 'Dark',
    },
    toolbar: {
      connect: 'Connect Nodes',
      cancelConnect: 'Cancel Connect',
      undo: 'Undo',
      redo: 'Redo',
      layoutRadial: 'Radial / Force',
      layoutTree: 'Hierarchical',
      layoutGrid: 'Grid',
      fitView: 'Fit View',
      resetView: 'Reset View',
      snapGrid: 'Snap Grid',
      searchCanvas: 'Search nodes on canvas...',
      alignLeft: 'Align Left',
      alignTop: 'Align Top',
      duplicateSelected: 'Duplicate',
      deleteSelected: 'Delete Selected',
      nodesCount: 'nodes',
      edgesCount: 'edges',
      selectedCount: 'selected',
      connectPrompt: 'Click source node, then click target node (or press Esc to cancel).',
      highlightKeyNodes: 'Highlight Key Nodes',
      redactedMode: 'Redacted Mode',
      redactedActive: 'Presentation masking active',
    },
    contextMenu: {
      runPivot: 'Run AI Pivot',
      generateDorks: 'Generate Dorks',
      duplicate: 'Duplicate',
      addConnected: 'Add Connected Node',
      delete: 'Delete',
    },
    inspector: {
      nodeSettings: 'Entity Inspector',
      edgeSettings: 'Relationship Inspector',
      graphBrief: 'Case Overview & Brief',
      entityType: 'Entity Type',
      confidence: 'Confidence Level',
      verificationStatus: 'Verification Status',
      unverified: 'Unverified',
      verified: 'Verified',
      markVerified: 'Mark as Verified',
      aiFlagHint: 'Generated by AI — verify against primary sources before trusting.',
      timestamp: 'Timestamp (UTC / Local)',
      refreshTimestamp: 'Now',
      aiTransforms: 'AI Transforms & OSINT Pivots',
      runPivot: 'Run OSINT Pivot (AI + Search)',
      runningPivot: 'Searching & Pivoting...',
      generateDorks: 'Generate Google Dorks & X-Ray Links',
      exposureHints: 'Risk & Exposure Hints',
      runningHints: 'Analyzing Exposure...',
      label: 'Label',
      subtitle: 'Subtitle / Role',
      shape: 'Node Shape',
      shapes: {
        card: 'Card',
        circle: 'Circle',
        diamond: 'Diamond',
        note: 'Note',
        group: 'Group',
      },
      color: 'Color Code',
      icon: 'Icon',
      changeIcon: 'Change Icon',
      properties: 'Attributes & Indicators',
      addProperty: 'Add Attribute',
      propKey: 'Key (e.g. ASN)',
      propValue: 'Value',
      richNotes: 'Analyst Notes (Markdown)',
      imageLabel: 'Avatar / Evidence Image',
      uploadImage: 'Upload',
      removeImage: 'Remove',
      urlLabel: 'Source URL',
      connections: 'Connected Edges',
      deleteNode: 'Delete Entity',
      deleteEdge: 'Delete Relationship',
      relationLabel: 'Relationship Label',
      direction: 'Direction',
      directions: {
        directed: 'Directed (→)',
        bidirectional: 'Bidirectional (↔)',
        undirected: 'Undirected (—)',
      },
      lineStyle: 'Line Style',
      styles: {
        solid: 'Solid',
        dashed: 'Dashed',
        dotted: 'Dotted',
      },
      curveStyle: 'Curve Style',
      curves: {
        bezier: 'Curved',
        straight: 'Straight',
        step: 'Stepped',
      },
      thickness: 'Weight',
      graphTitle: 'Case Name',
      graphDesc: 'Investigation Summary',
      caseNarrative: 'Investigation Dossier (Markdown)',
      dimensions: 'Size (W × H)',
      lockPos: 'Lock Position',
    },
    matrix: {
      title: 'Entities & Relationships Matrix',
      subtitle: 'Inspect, batch-edit, and audit investigation entities, confidence levels, and links.',
      nodesTab: 'Entities',
      edgesTab: 'Relationships',
      searchPlaceholder: 'Filter table...',
      addNodeRow: '+ Add Entity',
      colLabel: 'Label',
      colSubtitle: 'Subtitle',
      colShape: 'Shape',
      colColor: 'Color',
      colProps: 'Attributes',
      colActions: 'Actions',
      colSource: 'Source',
      colRelation: 'Relation',
      colTarget: 'Target',
      colStyle: 'Style',
      openInCanvas: 'Focus',
      exportCsvEntities: 'Export Entities CSV',
      exportCsvEdges: 'Export Connections CSV',
    },
    timeline: {
      title: 'Chronological Investigation Timeline',
      subtitle: 'Track timestamped entities, infrastructure registrations, and evidence events over time.',
      statDated: 'Dated Nodes',
      statSpan: 'Time Span',
      statUndated: 'Undated Nodes',
      statLinks: 'Chronology Links',
      searchPlaceholder: 'Filter timeline events...',
      allTypes: 'All Types',
      sortAsc: 'Oldest First',
      sortDesc: 'Newest First',
      axisTitle: 'Temporal Distribution',
      focusCanvas: 'Focus on Graph',
      editDate: 'Edit Timestamp',
      clearDate: 'Remove Date',
      sourceLink: 'Source',
      connectionsLabel: 'Linked Nodes',
      emptyDated: 'No nodes currently have a valid date timestamp. Assign dates below or in the Inspector.',
      emptyFiltered: 'No dated nodes match the current filters.',
      undatedTitle: 'Nodes Without Dates',
      undatedDesc: 'Assign a timestamp to include these nodes on the chronological timeline.',
      assignNow: 'Set Now',
      assignDate: 'Assign Date',
      addEntityBtn: '+ Add Dated Entity',
      detectedNote: 'Date detected in note',
      detectedAttr: 'Date detected in attributes',
    },
    templates: {
      title: 'Investigation Templates',
      subtitle: 'Launch a pre-structured OSINT link analysis graph or start with a blank canvas.',
      useTemplate: 'Load Case Template',
      nodesLabel: 'nodes',
      edgesLabel: 'edges',
    },
    exportCenter: {
      title: 'Export & Import Center',
      subtitle: 'Export your investigation case as CSV, JSON, PNG, SVG vector, GraphML (Maltego/yEd), or Markdown.',
      exportCsv: 'Export CSV (Entities & Connections)',
      exportCsvDesc: 'Spreadsheet-ready UTF-8 CSV containing all entities, attributes, and graph connections.',
      exportCsvAll: 'Combined CSV',
      exportCsvEntities: 'Entities CSV',
      exportCsvConnections: 'Connections CSV',
      exportPng: 'Download PNG Image',
      exportPngDesc: 'High-resolution diagram for incident reports and intelligence briefings.',
      exportSvg: 'Download SVG Vector',
      exportSvgDesc: 'Scalable vector graph editable in design tools.',
      exportJson: 'Export Case JSON',
      exportJsonDesc: 'Full case snapshot including nodes, edges, confidence, timestamps, and notes.',
      exportGraphml: 'Export GraphML (Maltego / yEd)',
      exportGraphmlDesc: 'Standard XML graph interchange format for external link-analysis tools.',
      exportMd: 'Export Markdown Report',
      exportMdDesc: 'Structured document summarizing every entity, source URL, and relationship.',
      importTitle: 'Import Case (JSON)',
      importDesc: 'Restore a previously exported .json investigation case.',
      importBtn: 'Choose JSON File',
      importSuccess: 'Investigation case imported successfully.',
      importError: 'Could not read file. Verify valid JSON format.',
    },
  },
  ka: {
    brand: 'Kvali...Graph',
    nav: {
      canvas: 'გრაფის ტილო',
      timeline: 'დროის ხაზი',
      matrix: 'ცხრილური ხედი',
      templates: 'შაბლონები',
      export: 'ექსპორტი / იმპორტი',
    },
    newGraph: '+ ელემენტი',
    auth: {
      usersAdmin: 'მომხმარებლები / ადმინი',
      changePassword: 'პაროლის შეცვლა',
      logout: 'გასვლა',
      roleAdmin: 'ადმინი',
      roleAnalyst: 'ანალიტიკოსი',
    },
    caseManager: {
      label: 'საქმეები',
      newCase: 'ახალი საქმე',
      newCasePlaceholder: 'ახალი გამოძიების სახელი...',
      rename: 'გადარქმევა',
      duplicate: 'დუბლირება',
      delete: 'წაშლა',
      confirmDelete: 'წაშლა',
      cancel: 'გაუქმება',
      save: 'შენახვა',
      savedCount: 'საქმე',
      cannotDeleteLast: 'მინიმუმ ერთი საქმე უნდა დარჩეს',
    },
    commandBar: {
      casePlaceholder: 'გამოძიების საქმის სახელი...',
      addEntity: '+ ელემენტის დამატება',
      pasteText: 'ტექსტიდან ამოღება',
      generateReport: 'AI ანგარიში',
      opsecChecklist: 'OPSEC ჩეკლისტი',
      exportJson: 'JSON ექსპორტი',
      importJson: 'JSON იმპორტი',
      clearGraph: 'ტილოს გასუფთავება',
      clearConfirm: 'გსურთ გრაფის ყველა კვანძისა და კავშირის წაშლა?',
      confirmClear: 'წაშლის დადასტურება',
      cancel: 'გაუქმება',
      importError: 'JSON ფაილის ფორმატი არასწორია.',
      importedTitle: 'იმპორტირებული საქმე',
    },
    palette: {
      title: 'ელემენტების პალიტრა',
      quickEntities: 'OSINT ელემენტები',
      subCatalog: 'დამატებითი ხატულები',
      searchIcons: 'ელემენტის ან ხატულის ძიება...',
      addNote: 'მტკიცებულება',
      addGroup: 'ჯგუფის ჩარჩო',
      projects: 'საქმეები',
      createProject: 'ახალი საქმე',
      duplicate: 'დუბლირება',
      delete: 'წაშლა',
      language: 'ენა',
      theme: 'თემა',
      light: 'ნათელი',
      dark: 'მუქი',
    },
    toolbar: {
      connect: 'დაკავშირება',
      cancelConnect: 'გაუქმება',
      undo: 'უკან',
      redo: 'წინ',
      layoutRadial: 'რადიალური',
      layoutTree: 'იერარქიული',
      layoutGrid: 'ბადე',
      fitView: 'ცენტრირება',
      resetView: '100% ხედი',
      snapGrid: 'ბადეზე მიბმა',
      searchCanvas: 'ძიება ტილოზე...',
      alignLeft: 'მარცხნივ სწორება',
      alignTop: 'ზემოთ სწორება',
      duplicateSelected: 'დუბლირება',
      deleteSelected: 'წაშლა',
      nodesCount: 'კვანძი',
      edgesCount: 'კავშირი',
      selectedCount: 'მონიშნული',
      connectPrompt: 'აირჩიეთ საწყისი კვანძი, შემდეგ — სამიზნე (გაუქმება: Esc).',
      highlightKeyNodes: 'მთავარი კვანძები',
      redactedMode: 'დაფარული რეჟიმი',
      redactedActive: 'სენსიტიური მონაცემები დაფარულია',
    },
    contextMenu: {
      runPivot: 'AI გაშლა (OSINT Pivot)',
      generateDorks: 'Google Dorks-ის შექმნა',
      duplicate: 'დუბლირება',
      addConnected: 'დაკავშირებული კვანძის დამატება',
      delete: 'წაშლა',
    },
    inspector: {
      nodeSettings: 'ელემენტის ინსპექტორი',
      edgeSettings: 'კავშირის რედაქტორი',
      graphBrief: 'საქმის აღწერა და დოსიე',
      entityType: 'ელემენტის ტიპი',
      confidence: 'სანდოობის დონე',
      verificationStatus: 'ვერიფიკაციის სტატუსი',
      unverified: 'დაუმოწმებელი',
      verified: 'დადასტურებული',
      markVerified: 'დადასტურებულად მონიშვნა',
      aiFlagHint: 'შექმნილია AI-ით — გადაამოწმეთ პირველად წყაროებთან.',
      timestamp: 'დროის ნიშნული',
      refreshTimestamp: 'განახლება',
      aiTransforms: 'AI ტრანსფორმაციები და OSINT',
      runPivot: 'OSINT გაშლა (AI + ძიება)',
      runningPivot: 'მიმდინარეობს ძიება...',
      generateDorks: 'Google Dorks და X-Ray ბმულები',
      exposureHints: 'რისკისა და პასიური შემოწმების რჩევები',
      runningHints: 'ანალიზი...',
      label: 'სახელწოდება',
      subtitle: 'ქვესათაური / როლი',
      shape: 'ფორმა',
      shapes: {
        card: 'ბარათი',
        circle: 'წრე',
        diamond: 'რომბი',
        note: 'ჩანაწერი',
        group: 'ჯგუფი',
      },
      color: 'ფერი',
      icon: 'ხატულა',
      changeIcon: 'ხატულის შეცვლა',
      properties: 'ატრიბუტები',
      addProperty: 'ველის დამატება',
      propKey: 'ველი',
      propValue: 'მნიშვნელობა',
      richNotes: 'შენიშვნები (Markdown)',
      imageLabel: 'სურათი / ავატარი',
      uploadImage: 'ატვირთვა',
      removeImage: 'წაშლა',
      urlLabel: 'წყაროს ბმული (URL)',
      connections: 'დაკავშირებული კვანძები',
      deleteNode: 'კვანძის წაშლა',
      deleteEdge: 'კავშირის წაშლა',
      relationLabel: 'კავშირის წარწერა',
      direction: 'მიმართულება',
      directions: {
        directed: 'ცალმხრივი (→)',
        bidirectional: 'ორმხრივი (↔)',
        undirected: 'ხაზი (—)',
      },
      lineStyle: 'ხაზის სტილი',
      styles: {
        solid: 'უწყვეტი',
        dashed: 'წყვეტილი',
        dotted: 'წერტილოვანი',
      },
      curveStyle: 'მრუდი',
      curves: {
        bezier: 'მომრგვალებული',
        straight: 'პირდაპირი',
        step: 'კუთხოვანი',
      },
      thickness: 'სისქე',
      graphTitle: 'საქმის სახელწოდება',
      graphDesc: 'მოკლე აღწერა',
      caseNarrative: 'ანალიტიკური დოსიე (Markdown)',
      dimensions: 'ზომა (სიგანე × სიმაღლე)',
      lockPos: 'პოზიციის დაფიქსირება',
    },
    matrix: {
      title: 'კვანძებისა და კავშირების ცხრილი',
      subtitle: 'დაათვალიერეთ და დაარედაქტირეთ საქმის ყველა ელემენტი და კავშირი.',
      nodesTab: 'კვანძები',
      edgesTab: 'კავშირები',
      searchPlaceholder: 'ძიება ცხრილში...',
      addNodeRow: '+ ახალი კვანძი',
      colLabel: 'სახელწოდება',
      colSubtitle: 'ქვესათაური',
      colShape: 'ფორმა',
      colColor: 'ფერი',
      colProps: 'ატრიბუტები',
      colActions: 'მოქმედება',
      colSource: 'საწყისი',
      colRelation: 'კავშირი',
      colTarget: 'სამიზნე',
      colStyle: 'სტილი',
      openInCanvas: 'ჩვენება',
      exportCsvEntities: 'ელემენტების CSV',
      exportCsvEdges: 'კავშირების CSV',
    },
    timeline: {
      title: 'ქრონოლოგიური დროის ხაზი',
      subtitle: 'დააკვირდით თარიღის მქონე ელემენტებს, მოვლენების თანმიმდევრობასა და დროით კავშირებს.',
      statDated: 'თარიღიანი კვანძები',
      statSpan: 'დროითი შუალედი',
      statUndated: 'თარიღის გარეშე',
      statLinks: 'დროითი კავშირები',
      searchPlaceholder: 'ძიება დროის ხაზზე...',
      allTypes: 'ყველა ტიპი',
      sortAsc: 'ძველიდან ახლისკენ',
      sortDesc: 'ახლიდან ძველისკენ',
      axisTitle: 'დროითი განაწილება',
      focusCanvas: 'გრაფზე ნახვა',
      editDate: 'თარიღის შეცვლა',
      clearDate: 'თარიღის წაშლა',
      sourceLink: 'წყარო',
      connectionsLabel: 'კავშირები',
      emptyDated: 'ჯერ არც ერთ კვანძს არ აქვს მითითებული თარიღი. დაამატეთ თარიღი ქვემოთ ან ინსპექტორიდან.',
      emptyFiltered: 'არჩეულ ფილტრებს თარიღიანი კვანძები არ შეესაბამება.',
      undatedTitle: 'თარიღის გარეშე კვანძები',
      undatedDesc: 'მიანიჭეთ თარიღი ამ კვანძებს დროის ხაზზე გამოსაჩენად.',
      assignNow: 'მიმდინარე დრო',
      assignDate: 'თარიღის მინიჭება',
      addEntityBtn: '+ ელემენტის დამატება',
      detectedNote: 'თარიღი აღმოჩენილია შენიშვნაში',
      detectedAttr: 'თარიღი აღმოჩენილია ატრიბუტებში',
    },
    templates: {
      title: 'გამოძიების შაბლონები',
      subtitle: 'აირჩიეთ მზა სტრუქტურა ახალი OSINT საქმის დასაწყებად.',
      useTemplate: 'შაბლონის გახსნა',
      nodesLabel: 'კვანძი',
      edgesLabel: 'კავშირი',
    },
    exportCenter: {
      title: 'ექსპორტი და იმპორტი',
      subtitle: 'შეინახეთ გრაფი CSV, PNG, SVG, JSON, GraphML ან Markdown ფორმატში.',
      exportCsv: 'CSV ექსპორტი (ელემენტები და კავშირები)',
      exportCsvDesc: 'Excel-თან და ცხრილებთან თავსებადი UTF-8 CSV ყველა ელემენტითა და კავშირით.',
      exportCsvAll: 'სრული CSV',
      exportCsvEntities: 'ელემენტები (.csv)',
      exportCsvConnections: 'კავშირები (.csv)',
      exportPng: 'PNG სურათის ჩამოტვირთვა',
      exportPngDesc: 'მაღალი ხარისხის გამოსახულება ანგარიშებისთვის.',
      exportSvg: 'SVG ვექტორული ფაილი',
      exportSvgDesc: 'მასშტაბირებადი ვექტორული გრაფი.',
      exportJson: 'JSON საქმის ექსპორტი',
      exportJsonDesc: 'სრული სარეზერვო ასლი ყველა ატრიბუტითა და ჩანაწერით.',
      exportGraphml: 'GraphML (Maltego / yEd)',
      exportGraphmlDesc: 'სტანდარტული XML ფორმატი ანალიტიკური პროგრამებისთვის.',
      exportMd: 'Markdown ანგარიში',
      exportMdDesc: 'ყველა კვანძის, წყაროსა და კავშირის ტექსტური შეჯამება.',
      importTitle: 'საქმის იმპორტი (JSON)',
      importDesc: 'ატვირთეთ ადრე შენახული .json ფაილი.',
      importBtn: 'JSON ფაილის არჩევა',
      importSuccess: 'საქმე წარმატებით იმპორტირდა.',
      importError: 'ფაილის წაკითხვა ვერ მოხერხდა.',
    },
  },
};
