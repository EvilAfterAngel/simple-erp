// lib/scripts/fetchTimezones.ts
import fs from 'fs';
import path from 'path';
import moment from 'moment-timezone';

function generateTimezonesFromPackage() {
  console.log('🌍 Generating timezones from moment-timezone...');
  
  try {
    // Get all timezone names from moment-timezone
    const timezones = moment.tz.names();
    
    console.log(`📊 Found ${timezones.length} timezone entries`);
    
    // Format them for your dropdown with offsets
    const formattedTimezones = timezones.map((tz: string) => {
      // Get the current offset for this timezone
      const offset = moment.tz(tz).format('Z');
      const offsetHours = offset.replace(':00', '');
      
      // Create a readable label
      let displayName = tz.replace(/_/g, ' ');
      
      // Special formatting for common zones
      if (tz === 'UTC') {
        displayName = 'UTC (Coordinated Universal Time)';
      } else if (tz.includes('/')) {
        const parts = tz.split('/');
        if (parts.length > 2) {
          displayName = `${parts[0]}/${parts[1]} - ${parts.slice(2).join(' ').replace(/_/g, ' ')}`;
        }
      }
      
      return {
        value: tz,
        label: `${displayName} (GMT${offsetHours})`
      };
    });
    
    // Sort alphabetically by label
    formattedTimezones.sort((a, b) => a.label.localeCompare(b.label));
    
    // Ensure data directory exists
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
      console.log(`📁 Created data directory: ${dataDir}`);
    }
    
    // Save to a file
    const filePath = path.join(dataDir, 'timezones.json');
    fs.writeFileSync(filePath, JSON.stringify(formattedTimezones, null, 2));
    
    console.log(`✅ Successfully generated ${formattedTimezones.length} timezones with offsets`);
    console.log(`📁 Location: ${filePath}`);
    console.log(`🎉 First 3 entries:`, formattedTimezones.slice(0, 3));
    
  } catch (error) {
    console.error('❌ Failed to generate timezones:', error);
    process.exit(1);
  }
}

// Run the function
generateTimezonesFromPackage();