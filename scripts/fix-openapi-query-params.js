#!/usr/bin/env node

/**
 * This script fixes OpenAPI paths with query parameters in the URL
 * by moving them to the parameters array with "in: query"
 */

const fs = require('fs');
const yaml = require('js-yaml');
const path = require('path');

// Check if a filename was provided
if (process.argv.length < 3) {
  console.error('Usage: node fix-openapi-query-params.js <path-to-openapi-yaml>');
  process.exit(1);
}

const filePath = process.argv[2];

// Check if the file exists
if (!fs.existsSync(filePath)) {
  console.error(`File not found: ${filePath}`);
  process.exit(1);
}

console.log(`Fixing OpenAPI query parameters in: ${filePath}`);

try {
  // Read and parse the YAML file
  const yamlContent = fs.readFileSync(filePath, 'utf8');
  const spec = yaml.load(yamlContent);

  // Check if it has a paths object
  if (!spec.paths) {
    console.error('No paths found in the OpenAPI spec');
    process.exit(1);
  }

  let fixedAnyPaths = false;
  const newPaths = {};

  // Loop through all paths
  Object.keys(spec.paths).forEach(pathKey => {
    // Check if the path contains a query parameter (?)
    if (pathKey.includes('?')) {
      fixedAnyPaths = true;
      console.log(`Fixing path: ${pathKey}`);

      // Split the path into the base path and query string
      const [basePath, queryString] = pathKey.split('?');

      // Parse the query parameters
      const queryParams = new URLSearchParams(queryString)
      const queryParamEntries = [...queryParams.entries()];

      // In OpenAPI, query params come in the format {param}
      // Let's also handle special case where the parameter is in {param} format
      const paramRegex = /[?&]([^=]+)=\{([^}]+)\}/g;
      let match;
      const extractedParams = [];

      while ((match = paramRegex.exec(pathKey)) !== null) {
        extractedParams.push({
          name: match[2], // The name inside the braces
          queryParamName: match[1] // The name before the equals
        });
      }

      // Get the path item object
      const pathItem = spec.paths[pathKey];

      // Create the new path in the spec
      newPaths[basePath] = pathItem;

      // Process each operation in the path item
      Object.keys(pathItem).forEach(method => {
        if (['get', 'post', 'put', 'delete', 'patch', 'options', 'head'].includes(method)) {
          // Initialize parameters array if it doesn't exist
          if (!pathItem[method].parameters) {
            pathItem[method].parameters = [];
          }

          // Add each query parameter to the parameters array
          extractedParams.forEach(param => {
            // Check if parameter already exists
            const existingParam = pathItem[method].parameters.find(p =>
              p.name === param.name && p.in === 'query'
            );

            if (!existingParam) {
              pathItem[method].parameters.push({
                name: param.name,
                in: 'query',
                schema: {
                  type: 'string'
                },
                required: false // You might want to set this to true for required params
              });
              console.log(`Added query parameter: ${param.name} to ${method.toUpperCase()} ${basePath}`);
            }
          });
        }
      });

      // Remove the old path with query parameters
      delete spec.paths[pathKey];
    } else {
      // Keep paths without query parameters
      newPaths[pathKey] = spec.paths[pathKey];
    }
  });

  // Replace all paths with the fixed paths
  spec.paths = newPaths;

  if (!fixedAnyPaths) {
    console.log('No paths with query parameters found');
    process.exit(0);
  }

  // Write the fixed spec back to a file
  const outputPath = path.join(
    path.dirname(filePath),
    path.basename(filePath, path.extname(filePath)) + '-fixed' + path.extname(filePath)
  );

  fs.writeFileSync(outputPath, yaml.dump(spec, { lineWidth: -1 }));
  console.log(`Fixed OpenAPI spec written to: ${outputPath}`);

  // Now copy the fixed file to the original
  fs.copyFileSync(outputPath, filePath);
  console.log(`Successfully updated original file: ${filePath}`);

  process.exit(0);
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
