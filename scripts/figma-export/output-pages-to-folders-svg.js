import { kebabCase } from 'change-case';
import fs from 'fs';
import path from 'path';

export default ({
  output,
  getDirname = options => `${options.pageName}${path.sep}${options.dirname}`,
  getBasename = options =>
    `${options.pathToComponent.length ? `${kebabCase(options.pathToComponent[0].name)}-` : ''}${options.basename}.svg`
}) => {
  return pages => {
    pages.forEach(({ name: pageName, components }) => {
      const outputFolder = `${output}/${pageName}/icons`;
      components.forEach(({ name: componentName, svg, figmaExport }) => {
        const options = Object.assign({ pageName, componentName }, figmaExport);
        const filePath = path.resolve(outputFolder, getDirname(options));
        fs.mkdirSync(filePath, { recursive: true });
        fs.writeFileSync(path.resolve(filePath, getBasename(options)), svg);
      });
    });

    // figma-export awaits each outputter
    return Promise.resolve();
  };
};
